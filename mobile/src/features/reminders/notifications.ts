import { Platform } from 'react-native';
import { getReminders } from '@/api/reminders';

const channelId = 'study-reminders';
const identifierPrefix = 'campusmate:reminder:';
const isNative = Platform.OS === 'android' || Platform.OS === 'ios';
let accountId: string | null = null;
let accountGeneration = 0;
let refreshRequest: AbortController | undefined;
let nativeQueue: Promise<void> = Promise.resolve();
let handlerInstalled = false;

export function setReminderAccount(id: string | null) {
  if (accountId === id) return;
  accountId = id;
  accountGeneration++;
  refreshRequest?.abort();
  refreshRequest = undefined;
}

async function loadNotifications() {
  const notifications = await import('expo-notifications');
  if (!handlerInstalled) {
    notifications.setNotificationHandler({
      handleNotification: async notification => {
        const show = accountId !== null && notification.request.content.data?.accountId === accountId;
        return { shouldShowBanner: show, shouldShowList: show, shouldPlaySound: show, shouldSetBadge: false };
      },
    });
    handlerInstalled = true;
  }
  return notifications;
}

export async function initializeReminders() {
  if (isNative) await loadNotifications().catch(() => undefined);
}

function queueNativeOperation(operation: () => Promise<void>) {
  const result = nativeQueue.then(operation);
  nativeQueue = result.catch(() => undefined);
  return result;
}

export async function refreshReminders() {
  if (!isNative || !accountId) return;
  const owner = accountId;
  const generation = accountGeneration;
  refreshRequest?.abort();
  const request = new AbortController();
  refreshRequest = request;
  const sameSession = () => accountGeneration === generation;
  const latestRequest = () => sameSession() && refreshRequest === request;

  try {
    const reminders = await getReminders(request.signal);
    if (!latestRequest()) return;
    await queueNativeOperation(async () => {
      if (!latestRequest()) return;
      const notifications = await loadNotifications();
      const existing = await notifications.getAllScheduledNotificationsAsync();
      const upcoming = reminders.filter(reminder => Date.parse(reminder.triggerAtUtc) > Date.now());
      const identifiers = new Set(upcoming.map(reminder => identifierPrefix + reminder.id));

      for (const { identifier } of existing) {
        if (!sameSession()) return;
        if (identifier.startsWith(identifierPrefix) && !identifiers.has(identifier)) {
          await notifications.cancelScheduledNotificationAsync(identifier);
        }
      }

      if (!sameSession() || upcoming.length === 0) return;
      if (Platform.OS === 'android') {
        await notifications.setNotificationChannelAsync(channelId, {
          name: 'Nhắc nhở học tập',
          importance: notifications.AndroidImportance.HIGH,
        });
      }
      const canNotify = (permission: Awaited<ReturnType<typeof notifications.getPermissionsAsync>>) =>
        permission.granted || permission.ios?.status === notifications.IosAuthorizationStatus.PROVISIONAL;
      let permission = await notifications.getPermissionsAsync();
      if (!sameSession()) return;
      if (permission.status === 'undetermined' && permission.canAskAgain) {
        permission = await notifications.requestPermissionsAsync();
      }
      if (!canNotify(permission)) return;

      for (const reminder of upcoming) {
        if (!sameSession()) return;
        const date = new Date(reminder.triggerAtUtc);
        if (date.getTime() <= Date.now()) continue;
        await notifications.scheduleNotificationAsync({
          identifier: identifierPrefix + reminder.id,
          content: {
            title: reminder.kind === 'task' ? 'Sắp đến hạn công việc' : 'Sắp đến giờ học',
            body: reminder.title,
            sound: 'default',
            data: { ...reminder, accountId: owner },
          },
          trigger: { type: notifications.SchedulableTriggerInputTypes.DATE, date, channelId },
        });
      }
    });
  } catch {
    // A failed download leaves pending reminders in place. The next sync can retry.
  } finally {
    if (refreshRequest === request) refreshRequest = undefined;
  }
}

export async function requestExactReminderPermission() {
  if (Platform.OS !== 'android') return;
  const notifications = await loadNotifications();
  const permission = await notifications.requestExactAlarmPermissionsAsync();
  if (permission.granted) await refreshReminders();
}

export async function clearReminders() {
  setReminderAccount(null);
  if (!isNative) return;
  await queueNativeOperation(async () => {
    const notifications = await loadNotifications();
    await Promise.all([notifications.cancelAllScheduledNotificationsAsync(), notifications.dismissAllNotificationsAsync()]);
  });
}
