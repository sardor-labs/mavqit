import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { NOTIFIABLE_PRAYERS, PRAYER_NAMES_UZ } from '../data/islamicDates';
import { AppSettings, DayPrayerTimes } from '../types';

const ADHAN_CHANNEL_ID = 'adhan-channel';
const REMINDER_CHANNEL_ID = 'reminder-channel';

let handlerConfigured = false;

export function configureNotifications(): void {
  if (Platform.OS === 'web' || handlerConfigured) return;
  handlerConfigured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function ensureNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(ADHAN_CHANNEL_ID, {
    name: 'Namoz vaqtlari (Azon)',
    description: 'Har bir namoz vaqti kirganda azon va bildirishnoma yuboradi',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'adhan.wav',
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#065F46',
    enableVibrate: true,
  });

  await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
    name: 'Namozdan oldingi eslatma',
    description: 'Namoz kirishidan 10-15 daqiqa oldin eslatma yuboradi',
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: 'default',
    lightColor: '#C9962B',
  });
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    configureNotifications();
    await ensureNotificationChannels();

    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) return true;

    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

function buildPrayerDate(day: DayPrayerTimes, hhmm: string): Date {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10) || 0);
  return new Date(day.gregorianYear, day.gregorianMonth - 1, day.gregorianDay, h, m, 0, 0);
}

/**
 * Cancels previous schedules and schedules up to 5 upcoming days of enabled prayers.
 */
export async function schedulePrayerNotifications(
  days: DayPrayerTimes[],
  settings: AppSettings,
  cityName: string
): Promise<number> {
  if (Platform.OS === 'web') return 0;

  try {
    configureNotifications();
    await Notifications.cancelAllScheduledNotificationsAsync();

    if (!settings.notificationsEnabled || days.length === 0) {
      return 0;
    }

    const perms = await Notifications.getPermissionsAsync();
    if (!perms.granted) {
      return 0;
    }

    await ensureNotificationChannels();

    const nowMs = Date.now();
    const todayKey = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(new Date().getDate()).padStart(2, '0')}`;

    const upcomingDays = days.filter((d) => d.dateKey >= todayKey).slice(0, 5);
    let scheduledCount = 0;

    for (const day of upcomingDays) {
      for (const prayerKey of NOTIFIABLE_PRAYERS) {
        if (!settings.prayerNotifications[prayerKey]) continue;

        const prayerTimeStr = day.timings[prayerKey];
        const prayerDate = buildPrayerDate(day, prayerTimeStr);
        const prayerName = PRAYER_NAMES_UZ[prayerKey];

        // Exact prayer notification
        if (prayerDate.getTime() > nowMs + 5000) {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: `${prayerName} vaqti kirdi`,
              body: `${cityName} · ${prayerTimeStr}. Alloh namozlaringizni qabul qilsin.`,
              sound: 'adhan.wav',
              color: '#065F46',
              data: { prayerKey, dateKey: day.dateKey },
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.DATE,
              date: prayerDate,
              channelId: ADHAN_CHANNEL_ID,
            },
          });
          scheduledCount++;
        }

        // Pre-prayer reminder (10 or 15 minutes before)
        if (settings.preReminderMinutes > 0) {
          const reminderDate = new Date(
            prayerDate.getTime() - settings.preReminderMinutes * 60 * 1000
          );
          if (reminderDate.getTime() > nowMs + 5000) {
            await Notifications.scheduleNotificationAsync({
              content: {
                title: `${prayerName} namoziga ${settings.preReminderMinutes} daqiqa qoldi`,
                body: `${cityName} · Namoz vaqti: ${prayerTimeStr}`,
                sound: 'default',
                color: '#C9962B',
                data: { prayerKey, type: 'reminder' },
              },
              trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DATE,
                date: reminderDate,
                channelId: REMINDER_CHANNEL_ID,
              },
            });
            scheduledCount++;
          }
        }
      }
    }

    return scheduledCount;
  } catch {
    return 0;
  }
}

export async function sendTestNotification(cityName: string): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const granted = await requestNotificationPermission();
  if (!granted) return false;

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Mavqit · Sinov',
        body: `${cityName} uchun azon bildirishnomalari muvaffaqiyatli sozlandi.`,
        sound: 'adhan.wav',
        color: '#065F46',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 2,
        channelId: ADHAN_CHANNEL_ID,
      },
    });
    return true;
  } catch {
    return false;
  }
}
