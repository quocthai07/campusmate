export type Note = {
  id: string;
  subjectId: string;
  title: string | null;
  content: string;
  createdAt: string;
  updatedAt: string;
};

export type NoteInput = {
  title: string | null;
  content: string;
};

export type DocumentItem = {
  id: string;
  subjectId: string;
  fileName: string;
  contentType: string;
  sizeInBytes: number;
  uploadedAt: string;
};

export type UploadFileAsset = {
  uri: string;
  name: string;
  mimeType?: string | null;
  size?: number | null;
  file?: File;
};

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
export const MAX_NOTE_TITLE_LENGTH = 200;
export const MAX_FILE_NAME_LENGTH = 255;

const fieldMessages: Record<string, Record<string, string>> = {
  title: { too_long: 'Tiêu đề tối đa 200 ký tự.' },
  content: { required: 'Vui lòng nhập nội dung ghi chú.' },
  file: { required: 'Vui lòng chọn một tệp để tải lên.' },
};

const problemMessages: Record<string, string> = {
  file_too_large: 'Tệp vượt quá giới hạn 10 MB.',
  empty_file: 'Không thể tải lên tệp trống (0 byte).',
  invalid_file_name: 'Tên tệp không hợp lệ.',
  file_name_too_long: 'Tên tệp quá dài (tối đa 255 ký tự).',
  subject_not_found: 'Môn học không còn tồn tại.',
  note_not_found: 'Ghi chú không còn tồn tại.',
  document_not_found: 'Tài liệu không còn tồn tại.',
};

export function validateNoteInput(title: string, content: string): {
  fields: Record<string, string[]>;
  input: NoteInput;
} {
  const fields: Record<string, string[]> = {};
  const trimmedTitle = title.trim();
  if (trimmedTitle.length > MAX_NOTE_TITLE_LENGTH) {
    fields.title = ['Tiêu đề tối đa 200 ký tự.'];
  }
  if (!content.trim()) {
    fields.content = ['Vui lòng nhập nội dung ghi chú.'];
  }
  return {
    fields,
    input: {
      title: trimmedTitle ? trimmedTitle : null,
      content,
    },
  };
}

export function validateUploadAsset(asset: Pick<UploadFileAsset, 'name' | 'size'>): string | null {
  const name = asset.name.trim();
  if (!name) return 'Tên tệp không hợp lệ.';
  if (name.length > MAX_FILE_NAME_LENGTH) return 'Tên tệp quá dài (tối đa 255 ký tự).';
  if (typeof asset.size !== 'number' || !Number.isFinite(asset.size)) {
    return 'Không xác định được dung lượng tệp. Vui lòng chọn lại.';
  }
  if (asset.size <= 0) return 'Không thể tải lên tệp trống (0 byte).';
  if (asset.size > MAX_DOCUMENT_BYTES) return 'Tệp vượt quá giới hạn 10 MB.';
  return null;
}

export function materialProblem(
  status: number,
  body: { code?: string; errors?: Record<string, string[]> } | null,
): { message?: string; fields: Record<string, string[]> } {
  const fields: Record<string, string[]> = {};
  for (const [key, values] of Object.entries(body?.errors ?? {})) {
    const fieldKey = key.toLowerCase();
    const list = Array.isArray(values) ? values : [values];
    fields[fieldKey] = list.map(code => fieldMessages[fieldKey]?.[String(code)] ?? String(code));
  }

  if (status === 413) {
    return { message: problemMessages.file_too_large, fields };
  }
  if (body?.code && problemMessages[body.code]) {
    return { message: problemMessages[body.code], fields };
  }
  const fieldText = Object.values(fields).flat().join(' ');
  return { message: fieldText || undefined, fields };
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1).replace('.', ',')} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2).replace('.', ',')} MB`;
}

export function fileExtensionLabel(fileName: string, contentType: string): string {
  const cleanName = fileName.trim();
  const dot = cleanName.lastIndexOf('.');
  if (dot > 0 && dot < cleanName.length - 1) {
    const ext = cleanName.slice(dot + 1).replace(/[^a-zA-Z0-9]/g, '');
    if (ext.length > 0 && ext.length <= 6) return ext.toUpperCase();
  }
  const mime = contentType.toLowerCase();
  if (mime.includes('pdf')) return 'PDF';
  if (mime.startsWith('image/')) return 'ẢNH';
  if (mime.includes('word') || mime.includes('document')) return 'DOC';
  if (mime.includes('presentation') || mime.includes('powerpoint')) return 'PPT';
  if (mime.includes('spreadsheet') || mime.includes('excel')) return 'XLS';
  if (mime.startsWith('text/')) return 'TXT';
  return 'TỆP';
}

export function isImageDocument(doc: Pick<DocumentItem, 'contentType' | 'fileName'>): boolean {
  if (doc.contentType.toLowerCase().startsWith('image/')) return true;
  return /\.(png|jpe?g|gif|webp|bmp)$/i.test(doc.fileName.trim());
}

export function safeLocalFileName(documentId: string, fileName: string): string {
  const cleanId = documentId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 36) || 'doc';
  const leaf = fileName.replace(/[\\/]/g, '_').trim();
  const dot = leaf.lastIndexOf('.');
  const rawExt = dot > 0 && dot < leaf.length - 1 ? leaf.slice(dot + 1).replace(/[^a-zA-Z0-9]/g, '').slice(0, 10) : '';
  const rawBase = (dot > 0 ? leaf.slice(0, dot) : leaf)
    .replace(/[đĐ]/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  const base = rawBase || 'file';
  return rawExt ? `${cleanId}_${base}.${rawExt}` : `${cleanId}_${base}`;
}

export function formatMaterialDate(iso: string, timeZone = 'Asia/Ho_Chi_Minh'): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('vi-VN', {
    timeZone,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
