import * as DocumentPicker from 'expo-document-picker';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { ApiError, cachedApiRequest, errorMessage } from '@/api/client';
import {
  createNote,
  deleteDocument,
  deleteNote,
  listDocuments,
  listNotes,
  updateNote,
  uploadDocument,
  type DocumentItem,
  type Note,
} from '@/api/materials';
import { createSubjectCatalogClient, type Schedule, type Subject } from '@/api/subjects/catalog';
import { listTasks, type Task } from '@/api/tasks';
import { AppIcon } from '@/components/ui/app-icon';
import {
  AppModal,
  AppText,
  Badge,
  Button,
  Card,
  InlineError,
  Screen,
  ScreenHeader,
  StateView,
  TextField,
  uiStyles,
} from '@/components/ui/app-ui';
import { Radius, Spacing } from '@/constants/theme';
import { useSession } from '@/features/auth/session';
import { displayDate } from '@/features/subjects/scheduleInput';
import TaskCard from '@/features/tasks/TaskCard';
import { useResource } from '@/hooks/use-resource';
import { useTheme } from '@/hooks/use-theme';
import { localFileSize, fetchAndCacheDocument, openLocalDocument, releaseDocumentUri } from './document-viewer';
import {
  fileExtensionLabel,
  formatFileSize,
  formatMaterialDate,
  validateNoteInput,
  validateUploadAsset,
} from './material-rules';

type TabKey = 'documents' | 'notes' | 'tasks' | 'schedules';

const tabItems: readonly [TabKey, string][] = [
  ['documents', 'Tài liệu'],
  ['notes', 'Ghi chú'],
  ['tasks', 'Bài tập'],
  ['schedules', 'Lịch học'],
];

const weekdayLabels: Record<string, string> = {
  Monday: 'Thứ Hai',
  Tuesday: 'Thứ Ba',
  Wednesday: 'Thứ Tư',
  Thursday: 'Thứ Năm',
  Friday: 'Thứ Sáu',
  Saturday: 'Thứ Bảy',
  Sunday: 'Chủ nhật',
};

function confirmRemoval(title: string, message: string, buttons: Parameters<typeof Alert.alert>[2]) {
  if (Platform.OS === 'web') {
    if (window.confirm(message)) buttons?.find(button => button.style === 'destructive')?.onPress?.();
    return;
  }
  Alert.alert(title, message, buttons);
}

function todayInZone(timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export default function SubjectMaterialsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const subjectId = typeof id === 'string' ? id : '';
  const { isOnline, user } = useSession();
  const c = useTheme();
  const timeZone = user?.timeZoneId ?? 'Asia/Ho_Chi_Minh';
  const today = todayInZone(timeZone);

  const [tab, setTab] = useState<TabKey>('documents');
  const catalogClient = useMemo(
    () => createSubjectCatalogClient((path, init) => cachedApiRequest(path, init)),
    [],
  );

  const loadSubject = useCallback(
    (signal: AbortSignal) => catalogClient.getSubject(subjectId, signal),
    [catalogClient, subjectId],
  );
  const loadDocuments = useCallback(
    (signal: AbortSignal) => listDocuments(subjectId, signal),
    [subjectId],
  );
  const loadNotes = useCallback(
    (signal: AbortSignal) => listNotes(subjectId, signal),
    [subjectId],
  );
  const loadTasks = useCallback(
    (signal: AbortSignal) => listTasks({ subjectId }, signal),
    [subjectId],
  );
  const loadSchedules = useCallback(
    (signal: AbortSignal) => catalogClient.listSchedules(subjectId, signal),
    [catalogClient, subjectId],
  );

  const subjectRes = useResource<Subject>(`subject:${subjectId}`, loadSubject);
  const documentsRes = useResource<DocumentItem[]>(`subject-documents:${subjectId}`, loadDocuments);
  const notesRes = useResource<Note[]>(`subject-notes:${subjectId}`, loadNotes);
  const tasksRes = useResource<Task[]>(`subject-tasks:${subjectId}`, loadTasks);
  const schedulesRes = useResource<Schedule[]>(`subject-schedules:${subjectId}`, loadSchedules);

  // Document states
  const [uploading, setUploading] = useState(false);
  const [openingDocId, setOpeningDocId] = useState<string | null>(null);
  const [deletingDocId, setDeletingDocId] = useState<string | null>(null);
  const [docError, setDocError] = useState('');
  const [imagePreview, setImagePreview] = useState<{ doc: DocumentItem; uri: string } | null>(null);

  // Note states
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  // Để bộ gõ hoàn tất ghép dấu mà không ghi ngược giá trị sau mỗi phím.
  const draft = useRef({ title: '', content: '' });
  const [noteFields, setNoteFields] = useState<Record<string, string[]>>({});
  const [noteSaveError, setNoteSaveError] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [deletingNoteId, setDeletingNoteId] = useState<string | null>(null);
  const [noteListError, setNoteListError] = useState('');

  const refreshing =
    subjectRes.loading ||
    (tab === 'documents' && documentsRes.loading) ||
    (tab === 'notes' && notesRes.loading) ||
    (tab === 'tasks' && tasksRes.loading) ||
    (tab === 'schedules' && schedulesRes.loading);

  const activeCachedAt =
    tab === 'documents'
      ? documentsRes.cachedAt
      : tab === 'notes'
        ? notesRes.cachedAt
        : tab === 'tasks'
          ? tasksRes.cachedAt
          : schedulesRes.cachedAt;

  function handleRefresh() {
    subjectRes.reload();
    if (tab === 'documents') documentsRes.reload();
    else if (tab === 'notes') notesRes.reload();
    else if (tab === 'tasks') tasksRes.reload();
    else schedulesRes.reload();
  }

  async function handleUploadDocument() {
    if (!isOnline || uploading || !subjectId) return;
    setDocError('');
    try {
      setUploading(true);
      const picked = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (picked.canceled || !picked.assets?.length) return;
      const asset = picked.assets[0];
      const size = asset.size ?? asset.file?.size ?? localFileSize(asset.uri);
      const validationError = validateUploadAsset({ name: asset.name, size });
      if (validationError) {
        setDocError(validationError);
        return;
      }
      await uploadDocument(subjectId, {
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType,
        size,
        file: asset.file,
      });
      documentsRes.reload();
    } catch (error) {
      setDocError(errorMessage(error));
    } finally {
      setUploading(false);
    }
  }

  async function handleOpenDocument(doc: DocumentItem) {
    if (!isOnline || openingDocId) return;
    setDocError('');
    setOpeningDocId(doc.id);
    try {
      const cached = await fetchAndCacheDocument(doc);
      if (cached.isImage) {
        setImagePreview({ doc, uri: cached.uri });
      } else {
        try {
          await openLocalDocument(cached.uri, doc);
        } finally {
          if (Platform.OS === 'web') setTimeout(() => releaseDocumentUri(cached.uri), 60000);
        }
      }
    } catch (error) {
      setDocError(errorMessage(error));
    } finally {
      setOpeningDocId(null);
    }
  }

  function closeImagePreview() {
    if (imagePreview) {
      releaseDocumentUri(imagePreview.uri);
      setImagePreview(null);
    }
  }

  function confirmDeleteDocument(doc: DocumentItem) {
    if (!isOnline || deletingDocId) return;
    confirmRemoval('Xóa tài liệu?', `Tệp "${doc.fileName}" sẽ bị xóa khỏi máy chủ và không thể khôi phục.`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa tài liệu',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            setDocError('');
            setDeletingDocId(doc.id);
            try {
              await deleteDocument(doc.id);
              documentsRes.reload();
            } catch (error) {
              setDocError(errorMessage(error));
            } finally {
              setDeletingDocId(null);
            }
          })();
        },
      },
    ]);
  }

  function openNewNoteModal() {
    if (!isOnline) return;
    setEditingNote(null);
    draft.current = { title: '', content: '' };
    setNoteFields({});
    setNoteSaveError('');
    setNoteModalOpen(true);
  }

  function openEditNoteModal(note: Note) {
    setEditingNote(note);
    draft.current = { title: note.title ?? '', content: note.content };
    setNoteFields({});
    setNoteSaveError('');
    setNoteModalOpen(true);
  }

  async function handleSaveNote() {
    if (!isOnline || savingNote || !subjectId) return;
    const { fields, input } = validateNoteInput(draft.current.title, draft.current.content);
    setNoteFields(fields);
    setNoteSaveError('');
    if (Object.keys(fields).length > 0) return;

    setSavingNote(true);
    try {
      if (editingNote) {
        await updateNote(editingNote.id, input);
      } else {
        await createNote(subjectId, input);
      }
      setNoteModalOpen(false);
      notesRes.reload();
    } catch (error) {
      // R-39: giữ nguyên nội dung đang nhập khi lưu thất bại.
      if (error instanceof ApiError && Object.keys(error.fields).length > 0) {
        setNoteFields(error.fields);
      }
      setNoteSaveError(errorMessage(error));
    } finally {
      setSavingNote(false);
    }
  }

  function confirmDeleteNote(note: Note) {
    if (!isOnline || deletingNoteId) return;
    const label = note.title?.trim() || 'ghi chú này';
    confirmRemoval('Xóa ghi chú?', `Bạn có chắc muốn xóa "${label}"?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa ghi chú',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            setNoteListError('');
            setDeletingNoteId(note.id);
            try {
              await deleteNote(note.id);
              notesRes.reload();
            } catch (error) {
              setNoteListError(errorMessage(error));
            } finally {
              setDeletingNoteId(null);
            }
          })();
        },
      },
    ]);
  }

  const subject = subjectRes.data;

  return (
    <Screen refreshing={refreshing} onRefresh={handleRefresh} cachedAt={!isOnline ? activeCachedAt : undefined}>
      <ScreenHeader title="Chi tiết môn" eyebrow="" onBack={() => router.back()} />

      {!subjectId ? (
        <StateView status="error" title="Không tìm thấy môn học" message="Đường dẫn môn học không hợp lệ." />
      ) : subjectRes.loading && !subject ? (
        <StateView status="loading" />
      ) : subjectRes.error && !subject ? (
        <StateView status="error" message={subjectRes.error} onRetry={subjectRes.reload} />
      ) : !subject ? (
        <StateView status="empty" title="Môn học không còn tồn tại" message="Quay lại danh sách môn để chọn môn khác." />
      ) : (
        <>
          <View style={[styles.banner, { backgroundColor: c.primary }]}>
            <View style={uiStyles.row}>
              <View style={[styles.subjectDot, { backgroundColor: subject.color, borderColor: c.onPrimary }]} />
              <AppText variant="caption" tone="onPrimary">
                {[subject.code, subject.credits !== null ? `${subject.credits} TÍN CHỈ` : null]
                  .filter(Boolean)
                  .join(' · ') || 'MÔN HỌC'}
              </AppText>
            </View>
            <AppText variant="heading" tone="onPrimary">
              {subject.name}
            </AppText>
            <AppText variant="bodySmall" tone="onPrimary">
              {subject.lecturer ? `GV. ${subject.lecturer}` : 'Chưa có giảng viên'}
            </AppText>
          </View>

          <View style={styles.tabRow}>
            {tabItems.map(([key, label]) => (
              <Button
                key={key}
                title={label}
                variant={tab === key ? 'primary' : 'secondary'}
                onPress={() => setTab(key)}
                style={styles.tabButton}
              />
            ))}
          </View>

          {tab === 'documents' && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <AppText variant="title">Tài liệu môn học</AppText>
                <AppText variant="bodySmall" tone="textSecondary">
                  Mỗi tệp tối đa 10 MB. Tệp được lưu trên máy chủ, vẫn mở được sau khi xóa tệp gốc trên điện thoại.
                </AppText>
              </View>

              <Button
                title={uploading ? 'Đang tải tệp lên…' : 'Tải tài liệu lên'}
                icon="upload"
                loading={uploading}
                disabled={!isOnline || uploading}
                onPress={() => void handleUploadDocument()}
              />

              <InlineError message={docError} />
              {documentsRes.error && documentsRes.data && <StateView status="error" message={documentsRes.error} onRetry={documentsRes.reload} />}

              {documentsRes.loading && !documentsRes.data ? (
                <StateView status="loading" />
              ) : documentsRes.error && !documentsRes.data ? (
                <StateView status="error" message={documentsRes.error} onRetry={documentsRes.reload} />
              ) : !documentsRes.data?.length ? (
                <StateView
                  status="empty"
                  title="Chưa có tài liệu"
                  message="Chọn Tải tài liệu lên để lưu PDF, bài giảng hoặc ảnh cho môn học này."
                />
              ) : (
                documentsRes.data.map(doc => {
                  const ext = fileExtensionLabel(doc.fileName, doc.contentType);
                  const isPdf = ext === 'PDF';
                  const isBusyOpen = openingDocId === doc.id;
                  const isBusyDelete = deletingDocId === doc.id;
                  return (
                    <Card key={doc.id}>
                      <View style={uiStyles.row}>
                        <View
                          style={[
                            styles.fileBadgeIcon,
                            { backgroundColor: isPdf ? c.errorSurface : c.primarySubtle },
                          ]}>
                          <AppIcon name="file" color={isPdf ? c.error : c.primary} />
                        </View>
                        <View style={styles.fileCopy}>
                          <AppText variant="label" numberOfLines={2}>
                            {doc.fileName}
                          </AppText>
                          <AppText variant="caption" tone="textSecondary">
                            {[ext, formatFileSize(doc.sizeInBytes), formatMaterialDate(doc.uploadedAt, timeZone)]
                              .filter(Boolean)
                              .join(' · ')}
                          </AppText>
                        </View>
                      </View>
                      <View style={styles.actionRow}>
                        <Button
                          title={isBusyOpen ? 'Đang tải…' : 'Mở tệp'}
                          variant="secondary"
                          loading={isBusyOpen}
                          disabled={!isOnline || Boolean(openingDocId) || isBusyDelete}
                          onPress={() => void handleOpenDocument(doc)}
                          style={styles.flexButton}
                        />
                        <Button
                          title="Xóa"
                          variant="danger"
                          loading={isBusyDelete}
                          disabled={!isOnline || Boolean(deletingDocId)}
                          onPress={() => confirmDeleteDocument(doc)}
                        />
                      </View>
                    </Card>
                  );
                })
              )}
            </View>
          )}

          {tab === 'notes' && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <AppText variant="title">Ghi chú môn học</AppText>
                <AppText variant="bodySmall" tone="textSecondary">
                  Lưu nhanh ý chính bài giảng và câu hỏi ôn tập theo từng môn.
                </AppText>
              </View>

              <Button
                title="Thêm ghi chú"
                icon="plus"
                disabled={!isOnline}
                onPress={openNewNoteModal}
              />

              <InlineError message={noteListError} />
              {notesRes.error && notesRes.data && <StateView status="error" message={notesRes.error} onRetry={notesRes.reload} />}

              {notesRes.loading && !notesRes.data ? (
                <StateView status="loading" />
              ) : notesRes.error && !notesRes.data ? (
                <StateView status="error" message={notesRes.error} onRetry={notesRes.reload} />
              ) : !notesRes.data?.length ? (
                <StateView
                  status="empty"
                  title="Chưa có ghi chú"
                  message="Chọn Thêm ghi chú để tạo ghi chú đầu tiên cho môn học này."
                />
              ) : (
                notesRes.data.map(note => {
                  const isBusyDelete = deletingNoteId === note.id;
                  return (
                    <Card key={note.id}>
                      <View style={uiStyles.between}>
                        <AppText variant="title" style={styles.flexCopy}>
                          {note.title?.trim() || 'Ghi chú không tiêu đề'}
                        </AppText>
                        <Badge label="Ghi chú" tone="info" />
                      </View>
                      <AppText variant="bodySmall" tone="textSecondary" numberOfLines={4}>
                        {note.content}
                      </AppText>
                      <AppText variant="caption" tone="textSecondary">
                        Cập nhật: {formatMaterialDate(note.updatedAt, timeZone)}
                      </AppText>
                      <View style={styles.actionRow}>
                        <Button
                          title={isOnline ? 'Xem / Sửa' : 'Xem'}
                          variant="secondary"
                          onPress={() => openEditNoteModal(note)}
                          style={styles.flexButton}
                        />
                        <Button
                          title="Xóa"
                          variant="danger"
                          loading={isBusyDelete}
                          disabled={!isOnline || Boolean(deletingNoteId)}
                          onPress={() => confirmDeleteNote(note)}
                        />
                      </View>
                    </Card>
                  );
                })
              )}
            </View>
          )}

          {tab === 'tasks' && (
            <View style={styles.section}>
              <AppText variant="title">Bài tập của môn</AppText>
              {tasksRes.loading && !tasksRes.data ? (
                <StateView status="loading" />
              ) : tasksRes.error && !tasksRes.data ? (
                <StateView status="error" message={tasksRes.error} onRetry={tasksRes.reload} />
              ) : !tasksRes.data?.length ? (
                <StateView status="empty" title="Chưa có bài tập" message="Bài tập gắn với môn này sẽ xuất hiện tại đây." />
              ) : (
                tasksRes.data.map(task => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    subject={{ id: subject.id, name: subject.name, color: subject.color }}
                    today={today}
                  />
                ))
              )}
            </View>
          )}

          {tab === 'schedules' && (
            <View style={styles.section}>
              <AppText variant="title">Lịch học của môn</AppText>
              {schedulesRes.loading && !schedulesRes.data ? (
                <StateView status="loading" />
              ) : schedulesRes.error && !schedulesRes.data ? (
                <StateView status="error" message={schedulesRes.error} onRetry={schedulesRes.reload} />
              ) : !schedulesRes.data?.length ? (
                <StateView status="empty" title="Chưa có lịch học" message="Bạn có thể thêm lịch lặp trong màn hình Môn học." />
              ) : (
                schedulesRes.data.map(schedule => (
                  <Card key={schedule.id}>
                    <AppText variant="label">
                      {weekdayLabels[schedule.weekday] ?? schedule.weekday} · {schedule.startsAt.slice(0, 5)}–{schedule.endsAt.slice(0, 5)}
                    </AppText>
                    <AppText variant="bodySmall" tone="textSecondary">
                      {displayDate(schedule.startsOn)} đến {displayDate(schedule.endsOn)}
                    </AppText>
                    <AppText variant="caption" tone="textSecondary">
                      {(schedule.mode === 'online' ? 'Trực tuyến' : 'Trực tiếp') +
                        (schedule.room ? ` · ${schedule.room}` : '')}
                    </AppText>
                  </Card>
                ))
              )}
            </View>
          )}
        </>
      )}

      {noteModalOpen && <AppModal
        visible
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!savingNote) setNoteModalOpen(false);
        }}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
              <AppText variant="heading" accessibilityRole="header">
                {editingNote ? (isOnline ? 'Sửa ghi chú' : 'Chi tiết ghi chú') : 'Thêm ghi chú'}
              </AppText>

              <TextField
                label="Tiêu đề (tùy chọn)"
                defaultValue={editingNote?.title ?? ''}
                onChangeText={text => { draft.current.title = text; }}
                placeholder="Ví dụ: Tổng kết tuần 12"
                maxLength={200}
                editable={isOnline && !savingNote}
                error={noteFields.title?.[0]}
              />

              <TextField
                label="Nội dung *"
                defaultValue={editingNote?.content ?? ''}
                onChangeText={text => { draft.current.content = text; }}
                placeholder="Nhập nội dung ghi chú..."
                multiline
                editable={isOnline && !savingNote}
                error={noteFields.content?.[0]}
                style={styles.noteInput}
              />

              <InlineError message={noteSaveError} />

              <View style={styles.actionRow}>
                <Button
                  title="Đóng"
                  variant="secondary"
                  disabled={savingNote}
                  onPress={() => setNoteModalOpen(false)}
                  style={styles.flexButton}
                />
                {isOnline && (
                  <Button
                    title={savingNote ? 'Đang lưu…' : 'Lưu ghi chú'}
                    loading={savingNote}
                    disabled={savingNote}
                    onPress={() => void handleSaveNote()}
                    style={styles.flexButton}
                  />
                )}
              </View>
            </ScrollView>
          </View>
        </View>
      </AppModal>}

      <AppModal
        visible={Boolean(imagePreview)}
        transparent
        animationType="fade"
        onRequestClose={closeImagePreview}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={styles.modalContent}>
              <AppText variant="title" numberOfLines={2}>
                {imagePreview?.doc.fileName}
              </AppText>
              {imagePreview && (
                <Image
                  source={{ uri: imagePreview.uri }}
                  contentFit="contain"
                  style={[styles.imagePreview, { backgroundColor: c.surfaceSecondary }]}
                />
              )}
              <View style={styles.actionRow}>
                <Button
                  title="Mở ứng dụng khác"
                  variant="secondary"
                  onPress={() => {
                    if (!imagePreview) return;
                    void openLocalDocument(imagePreview.uri, imagePreview.doc).catch(error =>
                      setDocError(errorMessage(error)),
                    );
                  }}
                  style={styles.flexButton}
                />
                <Button title="Đóng" onPress={closeImagePreview} style={styles.flexButton} />
              </View>
            </View>
          </View>
        </View>
      </AppModal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  banner: {
    padding: Spacing.gutter,
    borderRadius: Radius.card,
    gap: Spacing.md,
  },
  subjectDot: {
    width: 12,
    height: 12,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
  },
  tabRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  tabButton: {
    flexGrow: 1,
    paddingHorizontal: Spacing.md,
  },
  section: {
    gap: Spacing.md,
  },
  sectionHeader: {
    gap: Spacing.xs,
  },
  fileBadgeIcon: {
    padding: Spacing.md,
    borderRadius: Radius.input,
  },
  fileCopy: {
    flex: 1,
    gap: Spacing.xs,
  },
  flexCopy: {
    flex: 1,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  flexButton: {
    flex: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: Spacing.gutter,
  },
  modalCard: {
    borderRadius: Radius.card,
    borderWidth: 1,
    maxHeight: '88%',
  },
  modalContent: {
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  noteInput: {
    minHeight: 150,
    textAlignVertical: 'top',
  },
  imagePreview: {
    width: '100%',
    height: 340,
    borderRadius: Radius.input,
  },
});
