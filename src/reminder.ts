import * as Notifications from 'expo-notifications';
import { Linking, Platform } from 'react-native';
import { RELEASE_DAY } from './data';

const ID = 'recap-ready', CHANNEL = 'recap';
const supported = Platform.OS !== 'web';

if (supported) Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

/** Schedules the yearly notice on the phone itself, no server involved. Returns false when notifications are off. */
export async function scheduleReminder(ask: boolean): Promise<boolean> {
  if (!supported) return true;
  // Android 13+ only shows the permission question once a channel exists.
  await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Retrospectiva pronta', importance: Notifications.AndroidImportance.HIGH });
  let { granted, canAskAgain } = await Notifications.getPermissionsAsync();
  if (!granted && ask && canAskAgain) ({ granted } = await Notifications.requestPermissionsAsync());
  // Android stops showing the question after two refusals; only its settings can turn it on then.
  if (!granted && ask && !canAskAgain) await Linking.openSettings();
  if (!granted) return false;
  // The fixed identifier replaces the previous schedule instead of adding another one.
  await Notifications.scheduleNotificationAsync({
    identifier: ID,
    content: { title: 'Sua retrospectiva chegou', body: 'Seu ano em números está pronto. Vem ver.', color: '#ff6a45' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.YEARLY, channelId: CHANNEL, month: 11, day: RELEASE_DAY, hour: 10, minute: 0 },
  });
  return true;
}

/** The moment of the last tap on the notice, or null. Changes each time one is tapped. */
export function useReminderTap(): number | null {
  if (!supported) return null;
  // Platform never changes while running, so the hook order is stable.
  const response = Notifications.useLastNotificationResponse();
  return response?.notification.request.identifier === ID ? response.notification.date : null;
}
export const clearReminderTap = () => { if (supported) Notifications.clearLastNotificationResponse(); };
