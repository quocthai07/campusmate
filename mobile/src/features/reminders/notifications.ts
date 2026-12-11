import { Platform } from 'react-native';
// No reminder endpoint exists yet. Do not replace previously scheduled reminders
// with an empty list, or calculate server-owned reminder rules on the client.
export async function refreshReminders() { return { available: false as const }; }
export async function clearReminders() {
  if (Platform.OS === 'web') return;
  const Notifications = await import('expo-notifications');
  await Notifications.cancelAllScheduledNotificationsAsync();
}
