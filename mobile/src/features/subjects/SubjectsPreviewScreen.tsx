import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { demoSubjectProgress, demoSubjects } from '@/api/demo';
import { AppIcon } from '@/components/ui/app-icon';
import { AppText, Card, IconButton, ProgressBar, Screen, ScreenHeader, uiStyles } from '@/components/ui/app-ui';
import { useTheme } from '@/hooks/use-theme';
export default function SubjectsPreviewScreen() {
  const c = useTheme();
  return <Screen><ScreenHeader title="Môn học" subtitle="4 môn học đang đồng hành cùng bạn." right={<IconButton name="plus" label="Thêm môn học không khả dụng trong chế độ xem mẫu" onPress={() => undefined} disabled />} />
    {demoSubjects.map(subject => {
      const progress = demoSubjectProgress[subject.id];
      return <Pressable key={subject.id} accessibilityRole="button" accessibilityLabel={'Xem môn ' + subject.name} onPress={() => router.push({ pathname: '/subjects/[id]', params: { id: subject.id } })} style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
        <Card style={{ padding: 16, gap: 20 }}><View style={uiStyles.row}><View style={{ backgroundColor: c.primarySubtle, borderRadius: 14, padding: 12 }}><AppIcon name="book" color={subject.color} /></View><View style={{ flex: 1, gap: 4 }}><AppText variant="label" style={{ fontSize: 16, lineHeight: 24 }}>{subject.name}</AppText><AppText variant="caption" tone="textSecondary">{subject.code} · {subject.credits} tín chỉ</AppText></View></View>
          {progress ? <View style={{ gap: 12 }}><View style={uiStyles.between}><AppText variant="caption" tone="textSecondary">{progress.label}</AppText><AppText variant="caption" tone="primary">{progress.percent}%</AppText></View><ProgressBar value={progress.percent} color={subject.color} /></View> : <AppText variant="bodySmall" tone="textSecondary">Chưa có bài tập</AppText>}
        </Card>
      </Pressable>;
    })}
  </Screen>;
}
