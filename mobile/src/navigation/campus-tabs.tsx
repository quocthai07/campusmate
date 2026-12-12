import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon, type IconName } from '@/components/ui/app-icon';
import { AppText } from '@/components/ui/app-ui';
import RequireSession from '@/features/auth/RequireSession';
import { useTheme } from '@/hooks/use-theme';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];
const items: Record<string, { title: string; icon: IconName }> = {
  index: { title: 'Hôm nay', icon: 'home' }, timetable: { title: 'Lịch', icon: 'calendar' },
  tasks: { title: 'Công việc', icon: 'tasks' }, subjects: { title: 'Môn học', icon: 'book' }, focus: { title: 'Tập trung', icon: 'focus' },
};
function TabBar({ state, emitter, navigateToTab }: TabBarProps) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  return <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.surface, paddingBottom: insets.bottom }}>
    {state.routes.map((route, index) => {
      const item = items[route.name];
      if (!item) return null;
      const selected = state.index === index;
      return <Pressable key={route.key} accessibilityRole="tab" accessibilityLabel={item.title} accessibilityState={{ selected }} aria-selected={selected}
        onPress={() => { const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true }); if (!selected && !event.defaultPrevented) navigateToTab(route.key); }}
        style={({ pressed }) => ({ flex: 1, minHeight: 80, alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 10, paddingHorizontal: 2, opacity: pressed ? 0.7 : 1 })}>
        <View style={{ paddingHorizontal: 14, paddingVertical: 4, borderRadius: 20, backgroundColor: selected ? c.primarySubtle : 'transparent' }}><AppIcon name={item.icon} color={selected ? c.primary : c.textSecondary} /></View>
        <AppText variant="caption" tone={selected ? 'primary' : 'textSecondary'} style={{ textAlign: 'center' }}>{item.title}</AppText>
      </Pressable>;
    })}
  </View>;
}
export default function CampusTabs() {
  const c = useTheme();
  return <RequireSession><Tabs tabBar={props => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.background } }}>
    {Object.entries(items).map(([name, item]) => <Tabs.Screen key={name} name={name} options={{ title: item.title }} />)}
  </Tabs></RequireSession>;
}
