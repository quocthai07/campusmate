import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { AppText, Badge, Button, Card, Screen, ScreenHeader, TextField, uiStyles } from '@/components/ui/app-ui';
import { useSession } from '@/features/auth/session';
export default function TaskFormScreen() {
  const { mode } = useSession();
  const demo = mode === 'demo';
  const [title, setTitle] = useState(demo ? 'Hoàn thiện giao diện CampusMate' : '');
  const [subject, setSubject] = useState(demo ? 'Ứng dụng di động' : '');
  const [planned, setPlanned] = useState(demo ? '10/12/2026' : '');
  const [due, setDue] = useState(demo ? '12/12/2026' : '');
  const [time, setTime] = useState(demo ? '23:59' : '');
  const [priority, setPriority] = useState('Cao');
  return <Screen>
    <ScreenHeader eyebrow="" title="Thêm công việc" onBack={() => router.back()} />
    <AppText variant="heading">Bắt đầu từ một việc nhỏ.</AppText>
    <TextField label="Tiêu đề *" value={title} onChangeText={setTitle} multiline placeholder="Bạn muốn hoàn thành điều gì?" />
    <TextField label="Môn học (không bắt buộc)" value={subject} onChangeText={setSubject} placeholder="Không gắn môn học" />
    <View style={[uiStyles.row, { alignItems: 'flex-start', flexWrap: 'wrap' }]}>
      <View style={{ flex: 1, minWidth: 140 }}><TextField label="Ngày dự định" helper="Ngày bạn muốn làm" value={planned} onChangeText={setPlanned} placeholder="DD/MM/YYYY" maxLength={10} /></View>
      <View style={{ flex: 1, minWidth: 140 }}><TextField label="Hạn chót" helper="Ngày cần hoàn tất" value={due} onChangeText={setDue} placeholder="DD/MM/YYYY" maxLength={10} /></View>
    </View>
    <TextField label="Giờ hạn chót (tuỳ chọn)" value={time} onChangeText={setTime} placeholder="HH:mm" helper="Để trống giờ thì hạn chót là 23:59 của ngày đã chọn." maxLength={5} />
    <View style={{ gap: 12 }}><AppText variant="label">Mức ưu tiên</AppText><View style={uiStyles.row}>{['Thấp', 'Trung bình', 'Cao'].map(value => <Button key={value} title={value} variant={priority === value ? 'primary' : 'secondary'} onPress={() => setPriority(value)} style={{ flex: 1, paddingHorizontal: 6 }} />)}</View></View>
    <Card><Badge label="Xem trước biểu mẫu" tone="info" /><AppText variant="bodySmall" tone="textSecondary">{demo ? 'Đây là nội dung mẫu. Thay đổi trên biểu mẫu không được lưu.' : 'Tính năng lưu công việc đang được hoàn thiện. Nội dung bạn nhập được giữ khi còn ở màn hình này.'}</AppText><AppText variant="caption" tone="textSecondary">Nhắc trước hạn 1 ngày và 2 giờ. Ngày và giờ theo tài khoản.</AppText></Card>
    <Button title="Lưu công việc" icon="check" onPress={() => undefined} disabled />
  </Screen>;
}
