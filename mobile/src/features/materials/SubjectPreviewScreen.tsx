import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { demoSchedules, demoSubjects, demoTasks } from '@/api/demo';
import { AppIcon } from '@/components/ui/app-icon';
import { AppText, Button, Card, Screen, ScreenHeader, StateView, uiStyles } from '@/components/ui/app-ui';
import { Radius, Spacing } from '@/constants/theme';
import { useSession } from '@/features/auth/session';
import { useTheme } from '@/hooks/use-theme';
import TaskCard from '@/features/tasks/TaskCard';
const tabs = ['Lịch học', 'Bài tập', 'Tài liệu', 'Ghi chú'];
export default function SubjectPreviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { mode } = useSession();
  const c = useTheme();
  const subject = mode === 'demo' ? demoSubjects.find(value => value.id === id) : undefined;
  const [tab, setTab] = useState('Tài liệu');
  return <Screen><ScreenHeader title="Chi tiết môn" eyebrow="" onBack={() => router.back()} />
    {!subject ? <StateView status="empty" title="Nội dung chưa sẵn sàng" message="Bạn có thể quản lý môn học từ danh sách môn." /> : <>
      <View style={{ padding: Spacing.gutter, borderRadius: Radius.card, backgroundColor: c.primary, gap: 16 }}><AppText variant="caption" tone="onPrimary">{subject.code} · {subject.credits} TÍN CHỈ</AppText><AppText variant="heading" tone="onPrimary">{subject.name}</AppText><AppText variant="bodySmall" tone="onPrimary">{subject.lecturer ? 'GV. ' + subject.lecturer : 'Chưa có giảng viên'}</AppText></View>
      <View style={[uiStyles.row, { flexWrap: 'wrap', gap: 8 }]}>{tabs.map(value => <Button key={value} title={value} variant={tab === value ? 'primary' : 'secondary'} onPress={() => setTab(value)} style={{ flexGrow: 1, paddingHorizontal: 8 }} />)}</View>
      {tab === 'Tài liệu' && <><View style={{ gap: 8 }}><AppText variant="title">Tài liệu môn học</AppText><AppText variant="bodySmall" tone="textSecondary">Mỗi tệp tối đa 10 MB.</AppText></View><Button title="Tải tài liệu lên" icon="upload" onPress={() => undefined} disabled />
        {['Đặc tả CampusMate.pdf', 'Bài giảng tuần 12.pptx'].map((name, index) => <Card key={name} style={uiStyles.row}><View style={{ padding: 12, borderRadius: 12, backgroundColor: index ? c.warningSurface : c.errorSurface }}><AppIcon name="file" color={index ? c.warning : c.error} /></View><View style={{ flex: 1, gap: 4 }}><AppText variant="label">{name}</AppText><AppText variant="caption" tone="textSecondary">{index ? 'PPTX · 2,8 MB · 08/12/2026' : 'PDF · 1,2 MB · 10/12/2026'}</AppText></View></Card>)}<AppText variant="caption" tone="textSecondary">Danh sách minh họa. Chưa thể mở hoặc tải tệp trong chế độ xem mẫu.</AppText></>}
      {tab === 'Lịch học' && (demoSchedules.filter(value => value.subjectId === id).length ? demoSchedules.filter(value => value.subjectId === id).map(value => <Card key={value.id}><AppText variant="label">Thứ Năm · {value.startsAt.slice(0, 5)}–{value.endsAt.slice(0, 5)}</AppText><AppText variant="bodySmall" tone="textSecondary">{value.room} · Lặp hằng tuần</AppText></Card>) : <StateView status="empty" title="Chưa có lịch học" />)}
      {tab === 'Bài tập' && (id === 'mobile' ? <TaskCard task={demoTasks[1]} /> : id === 'database' ? demoTasks.filter(task => task.id !== 'ui').map(task => <TaskCard key={task.id} task={task} />) : <StateView status="empty" title="Chưa có bài tập" />)}
      {tab === 'Ghi chú' && <Card><AppText variant="title">Ghi chú tuần 12</AppText><AppText variant="bodySmall" tone="textSecondary">Tách route, giao diện và phần gọi API. Dùng theme chung cho màu, chữ và khoảng cách.</AppText><AppText variant="caption" tone="info">Nội dung mẫu</AppText></Card>}
    </>}
  </Screen>;
}
