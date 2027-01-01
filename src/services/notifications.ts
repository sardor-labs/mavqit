import { Linking, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  cancelAllNativeAlarms,
  cancelNativeAlarm,
  getScheduledNativeAlarms,
  isNativeAlarmAvailable,
  scheduleNativeAlarm,
  stopRingingAlarm,
} from '../../modules/mavqit-alarm';
import { getFastingDayInfo, NOTIFIABLE_PRAYERS, PRAYER_NAMES_UZ } from '../data/islamicDates';
import { getTahajjudInfo } from './prayerApi';
import { applyNativeCheckins } from './prayerTracker';
import {
  AppSettings,
  DayPrayerTimes,
  NotifiablePrayerKey,
  PrayerAlertMode,
  TahajjudSoundKey,
} from '../types';

const ADHAN_CHANNEL_ID = 'adhan-channel-v6';
const DROP_CHANNEL_ID = 'notif-drop-channel-v6';
const CHIME_CHANNEL_ID = 'notif-chime-channel-v6';
const SOFT_CHANNEL_ID = 'notif-soft-channel-v6';
const VIBRATE_CHANNEL_ID = 'vibrate-channel';
const SILENT_CHANNEL_ID = 'silent-channel';
const TAHAJJUD_ALARM_CHANNEL_ID = 'tahajjud-alarm-channel-v4';
const REMINDER_CHANNEL_ID = 'reminder-channel-v6';

const TAHAJJUD_ALARM_CATEGORY = 'tahajjud-alarm';
const STOP_ALARM_ACTION_ID = 'STOP_ALARM';
const CHECKIN_CATEGORY = 'prayer-checkin';
const CHECKIN_YES_ACTION_ID = 'CHECKIN_YES';
const CHECKIN_NO_ACTION_ID = 'CHECKIN_NO';

const DEPRECATED_CHANNELS = [
  'adhan-channel',
  'adhan-channel-v2',
  'adhan-channel-v3',
  'adhan-channel-v4',
  'adhan-channel-v5',
  'tone-channel',
  'reminder-channel',
  'reminder-channel-v2',
  'reminder-channel-v3',
  'reminder-channel-v4',
  'reminder-channel-v5',
  'notif-drop-channel',
  'notif-drop-channel-v2',
  'notif-drop-channel-v3',
  'notif-drop-channel-v4',
  'notif-drop-channel-v5',
  'notif-chime-channel',
  'notif-chime-channel-v2',
  'notif-chime-channel-v3',
  'notif-chime-channel-v4',
  'notif-chime-channel-v5',
  'notif-soft-channel',
  'notif-soft-channel-v2',
  'notif-soft-channel-v3',
  'notif-soft-channel-v4',
  'notif-soft-channel-v5',
  'tahajjud-alarm-channel',
  'tahajjud-alarm-channel-v2',
  'tahajjud-alarm-channel-v3',
];

let handlerConfigured = false;
let scheduleQueue: Promise<number> = Promise.resolve(0);
let scheduleGen = 0;

export function configureNotifications(): void {
  if (Platform.OS === 'web' || handlerConfigured) return;
  handlerConfigured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      priority: Notifications.AndroidNotificationPriority.HIGH,
    }),
  });
}

export async function ensureNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  for (const oldId of DEPRECATED_CHANNELS) {
    try {
      await Notifications.deleteNotificationChannelAsync(oldId);
    } catch {
      // Old channel may not exist on fresh installs
    }
  }

  await Notifications.setNotificationChannelAsync(ADHAN_CHANNEL_ID, {
    name: 'Namoz vaqtlari (Zamonaviy Azon)',
    description: 'Har bir namoz vaqti kirganda zamonaviy azon bilan eslatadi',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'adhan_modern.mp3',
    bypassDnd: true,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#065F46',
    enableLights: true,
    enableVibrate: true,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    audioAttributes: {
      usage: Notifications.AndroidAudioUsage.ALARM,
      contentType: Notifications.AndroidAudioContentType.SONIFICATION,
    },
  });

  await Notifications.setNotificationChannelAsync(DROP_CHANNEL_ID, {
    name: 'Namoz vaqtlari (Klassik)',
    description: 'Klassik MIUI bildirishnoma ovozi',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'notif_drop.ogg',
    bypassDnd: true,
    vibrationPattern: [0, 180, 120, 180],
    lightColor: '#C9962B',
    enableLights: true,
    enableVibrate: true,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    audioAttributes: {
      usage: Notifications.AndroidAudioUsage.ALARM,
      contentType: Notifications.AndroidAudioContentType.SONIFICATION,
    },
  });

  await Notifications.setNotificationChannelAsync(CHIME_CHANNEL_ID, {
    name: 'Namoz vaqtlari (Ksilofon)',
    description: 'Ravshan ksilofon bildirishnoma ovozi',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'notif_chime.ogg',
    bypassDnd: true,
    vibrationPattern: [0, 180, 120, 180],
    lightColor: '#C9962B',
    enableLights: true,
    enableVibrate: true,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    audioAttributes: {
      usage: Notifications.AndroidAudioUsage.ALARM,
      contentType: Notifications.AndroidAudioContentType.SONIFICATION,
    },
  });

  await Notifications.setNotificationChannelAsync(SOFT_CHANNEL_ID, {
    name: 'Namoz vaqtlari (Yorqin)',
    description: 'Yorqin zamonaviy bildirishnoma ovozi',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'notif_soft.ogg',
    bypassDnd: true,
    vibrationPattern: [0, 180, 120, 180],
    lightColor: '#C9962B',
    enableLights: true,
    enableVibrate: true,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    audioAttributes: {
      usage: Notifications.AndroidAudioUsage.ALARM,
      contentType: Notifications.AndroidAudioContentType.SONIFICATION,
    },
  });

  await Notifications.setNotificationChannelAsync(TAHAJJUD_ALARM_CHANNEL_ID, {
    name: 'Tahajjud uyg‘otgichi',
    description: 'Tahajjud vaqtida uyg‘otuvchi haqiqiy budilnik ovozi',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'alarm_clock.mp3',
    bypassDnd: true,
    enableLights: true,
    enableVibrate: true,
    vibrationPattern: [0, 700, 300, 700, 300, 700],
    lightColor: '#818CF8',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    audioAttributes: {
      usage: Notifications.AndroidAudioUsage.ALARM,
      contentType: Notifications.AndroidAudioContentType.SONIFICATION,
    },
  });

  await Notifications.setNotificationChannelAsync(VIBRATE_CHANNEL_ID, {
    name: 'Namoz vaqtlari (Tebranish)',
    description: 'Ovozsiz faqat tebranish orqali eslatadi',
    importance: Notifications.AndroidImportance.HIGH,
    sound: null,
    vibrationPattern: [0, 300, 200, 300],
    lightColor: '#C9962B',
    enableLights: true,
    enableVibrate: true,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });

  await Notifications.setNotificationChannelAsync(SILENT_CHANNEL_ID, {
    name: 'Namoz vaqtlari (Jim)',
    description: 'Ovoz va tebranishsiz jim bildirishnoma',
    importance: Notifications.AndroidImportance.LOW,
    sound: null,
    enableLights: true,
    enableVibrate: false,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });

  await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
    name: 'Qo‘shimcha eslatmalar',
    description: 'Namozdan oldingi, Juma va Saharlik eslatmalari',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'notif_soft.ogg',
    lightColor: '#C9962B',
    enableLights: true,
    enableVibrate: true,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    audioAttributes: {
      usage: Notifications.AndroidAudioUsage.NOTIFICATION,
      contentType: Notifications.AndroidAudioContentType.SONIFICATION,
    },
  });

  try {
    await Notifications.setNotificationCategoryAsync(TAHAJJUD_ALARM_CATEGORY, [
      {
        identifier: STOP_ALARM_ACTION_ID,
        buttonTitle: 'Uyg‘ondim · To‘xtatish',
        options: { opensAppToForeground: false },
      },
    ]);
    await Notifications.setNotificationCategoryAsync(CHECKIN_CATEGORY, [
      {
        identifier: CHECKIN_YES_ACTION_ID,
        buttonTitle: 'Ha, o‘qidim ✓',
        options: { opensAppToForeground: false },
      },
      {
        identifier: CHECKIN_NO_ACTION_ID,
        buttonTitle: 'Yo‘q',
        options: { opensAppToForeground: false },
      },
    ]);
  } catch {
    // Ignore on platforms/builds where categories are unsupported
  }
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

function mapAlertMode(mode: PrayerAlertMode): {
  channelId: string;
  sound: 'alarm_clock.mp3' | 'adhan_modern.mp3' | 'notif_drop.ogg' | 'notif_chime.ogg' | 'notif_soft.ogg' | undefined;
  rawName: string;
} {
  switch (mode) {
    case 'alarm':
      return { channelId: TAHAJJUD_ALARM_CHANNEL_ID, sound: 'alarm_clock.mp3', rawName: 'alarm_clock' };
    case 'drop':
      return { channelId: DROP_CHANNEL_ID, sound: 'notif_drop.ogg', rawName: 'notif_drop' };
    case 'chime':
      return { channelId: CHIME_CHANNEL_ID, sound: 'notif_chime.ogg', rawName: 'notif_chime' };
    case 'soft':
      return { channelId: SOFT_CHANNEL_ID, sound: 'notif_soft.ogg', rawName: 'notif_soft' };
    case 'vibrate':
      return { channelId: VIBRATE_CHANNEL_ID, sound: undefined, rawName: 'vibrate' };
    case 'silent':
      return { channelId: SILENT_CHANNEL_ID, sound: undefined, rawName: 'silent' };
    case 'adhan':
    default:
      return { channelId: ADHAN_CHANNEL_ID, sound: 'adhan_modern.mp3', rawName: 'adhan_modern' };
  }
}

function mapTahajjudSound(key: TahajjudSoundKey): {
  channelId: string;
  sound: 'alarm_clock.mp3' | 'adhan_modern.mp3' | 'notif_chime.ogg' | undefined;
  rawName: string;
  loop: boolean;
} {
  switch (key) {
    case 'adhan':
      return {
        channelId: ADHAN_CHANNEL_ID,
        sound: 'adhan_modern.mp3',
        rawName: 'adhan_modern',
        loop: false,
      };
    case 'chime':
      return {
        channelId: CHIME_CHANNEL_ID,
        sound: 'notif_chime.ogg',
        rawName: 'notif_chime',
        loop: false,
      };
    case 'vibrate':
      return {
        channelId: VIBRATE_CHANNEL_ID,
        sound: undefined,
        rawName: 'vibrate',
        loop: false,
      };
    case 'alarm':
    default:
      return {
        channelId: TAHAJJUD_ALARM_CHANNEL_ID,
        sound: 'alarm_clock.mp3',
        rawName: 'alarm_clock',
        loop: true,
      };
  }
}

async function runSchedulePrayerNotifications(
  days: DayPrayerTimes[],
  settings: AppSettings,
  cityName: string,
  gen: number
): Promise<number> {
  if (Platform.OS === 'web') return 0;

  const useNative = isNativeAlarmAvailable();

  try {
    configureNotifications();
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (useNative) {
      await cancelAllNativeAlarms();
    }

    if (gen !== scheduleGen) return 0;
    if (!settings.notificationsEnabled || days.length === 0) {
      return 0;
    }

    const perms = await Notifications.getPermissionsAsync();
    if (!perms.granted || gen !== scheduleGen) {
      return 0;
    }

    await ensureNotificationChannels();
    if (gen !== scheduleGen) return 0;

    const nowMs = Date.now();
    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(today.getDate()).padStart(2, '0')}`;

    const upcomingDays = days.filter((d) => d.dateKey >= todayKey).slice(0, 3);
    let scheduledCount = 0;

    for (let i = 0; i < upcomingDays.length; i++) {
      if (gen !== scheduleGen) return scheduledCount;
      const day = upcomingDays[i];
      const dayIndexInAll = days.findIndex((d) => d.dateKey === day.dateKey);
      const prevDay = dayIndexInAll > 0 ? days[dayIndexInAll - 1] : null;

      // 1. Per-prayer exact alarm + optional pre-reminder
      for (const prayerKey of NOTIFIABLE_PRAYERS) {
        if (!settings.prayerNotifications[prayerKey]) continue;

        const prayerTimeStr = day.timings[prayerKey];
        const prayerDate = buildPrayerDate(day, prayerTimeStr);
        const prayerName = PRAYER_NAMES_UZ[prayerKey];
        const alertMode = settings.prayerAlertModes?.[prayerKey] ?? 'adhan';
        const isFajrAlarm = prayerKey === 'Fajr' && alertMode === 'alarm';
        const { channelId, sound, rawName } = mapAlertMode(alertMode);

        if (prayerDate.getTime() > nowMs + 5000) {
          try {
            const title = isFajrAlarm
              ? 'Bomdod vaqti · Uyg‘oning!'
              : `${prayerName} vaqti kirdi`;
            const body = `${cityName} · ${prayerTimeStr}. Alloh namozlaringizni qabul qilsin.`;
            if (useNative) {
              await scheduleNativeAlarm({
                id: `prayer-${day.dateKey}-${prayerKey}`,
                timestamp: prayerDate.getTime(),
                title,
                body,
                soundName: rawName,
                mode: isFajrAlarm ? 'alarm' : 'prayer',
                vibrate: isFajrAlarm ? true : alertMode !== 'silent',
                loop: isFajrAlarm,
                fullScreen: isFajrAlarm,
              });
            } else {
              await Notifications.scheduleNotificationAsync({
                identifier: `prayer-${day.dateKey}-${prayerKey}`,
                content: {
                  title,
                  body,
                  ...(sound ? { sound } : { sound: false }),
                  color: isFajrAlarm ? '#E5B94C' : alertMode === 'adhan' ? '#065F46' : '#C9962B',
                  priority: Notifications.AndroidNotificationPriority.HIGH,
                  data: { prayerKey, dateKey: day.dateKey, mode: alertMode },
                },
                trigger: {
                  type: Notifications.SchedulableTriggerInputTypes.DATE,
                  date: prayerDate,
                  channelId,
                  delivery: 'alarmClock',
                },
              });
            }
            scheduledCount++;
          } catch (err) {
            console.warn('[Mavqit] Failed to schedule prayer notification:', prayerKey, err);
          }
        }

        if (settings.preReminderMinutes > 0) {
          const reminderDate = new Date(
            prayerDate.getTime() - settings.preReminderMinutes * 60 * 1000
          );
          if (reminderDate.getTime() > nowMs + 5000) {
            try {
              if (useNative) {
                await scheduleNativeAlarm({
                  id: `pre-${day.dateKey}-${prayerKey}`,
                  timestamp: reminderDate.getTime(),
                  title: `${prayerName} namoziga ${settings.preReminderMinutes} daqiqa qoldi`,
                  body: `${cityName} · Namoz vaqti: ${prayerTimeStr}`,
                  soundName: 'notif_soft',
                  mode: 'reminder',
                  vibrate: true,
                  loop: false,
                  fullScreen: false,
                });
              } else {
                await Notifications.scheduleNotificationAsync({
                  identifier: `pre-${day.dateKey}-${prayerKey}`,
                  content: {
                    title: `${prayerName} namoziga ${settings.preReminderMinutes} daqiqa qoldi`,
                    body: `${cityName} · Namoz vaqti: ${prayerTimeStr}`,
                    sound: 'notif_soft.ogg',
                    color: '#C9962B',
                    priority: Notifications.AndroidNotificationPriority.HIGH,
                    data: { prayerKey, dateKey: day.dateKey, type: 'reminder' },
                  },
                  trigger: {
                    type: Notifications.SchedulableTriggerInputTypes.DATE,
                    date: reminderDate,
                    channelId: REMINDER_CHANNEL_ID,
                    delivery: 'alarmClock',
                  },
                });
              }
              scheduledCount++;
            } catch (err) {
              console.warn('[Mavqit] Failed to schedule pre-reminder:', prayerKey, err);
            }
          }
        }

        // 30-minute post-prayer check-in ("O'qidingizmi?" with Ha / Yo'q directly in top notification)
        if (settings.postPrayerCheckEnabled) {
          const checkinDate = new Date(prayerDate.getTime() + 30 * 60 * 1000);
          if (checkinDate.getTime() > nowMs + 5000) {
            try {
              if (useNative) {
                await scheduleNativeAlarm({
                  id: `checkin-${day.dateKey}-${prayerKey}`,
                  timestamp: checkinDate.getTime(),
                  title: `${prayerName} namozini o‘qidingizmi?`,
                  body: `${cityName} · ${prayerTimeStr}`,
                  soundName: 'notif_soft',
                  mode: 'checkin',
                  vibrate: true,
                  loop: false,
                  fullScreen: false,
                });
              } else {
                await Notifications.scheduleNotificationAsync({
                  identifier: `checkin-${day.dateKey}-${prayerKey}`,
                  content: {
                    title: `${prayerName} namozini o‘qidingizmi?`,
                    body: `${cityName} · ${prayerTimeStr}`,
                    sound: 'notif_soft.ogg',
                    color: '#E5B94C',
                    priority: Notifications.AndroidNotificationPriority.HIGH,
                    categoryIdentifier: CHECKIN_CATEGORY,
                    data: { type: 'checkin', prayerKey, dateKey: day.dateKey },
                  },
                  trigger: {
                    type: Notifications.SchedulableTriggerInputTypes.DATE,
                    date: checkinDate,
                    channelId: REMINDER_CHANNEL_ID,
                    delivery: 'alarmClock',
                  },
                });
              }
              scheduledCount++;
            } catch (err) {
              console.warn('[Mavqit] Failed to schedule post-prayer check-in:', prayerKey, err);
            }
          }
        }
      }

      // 2. Tahajjud full-screen alarm (custom HH:MM time OR automatic night last third)
      if (settings.tahajjudReminderEnabled) {
        const tahajjud = getTahajjudInfo(prevDay ?? day, day);
        const customTime =
          settings.tahajjudCustomTime &&
          /^([01]\d|2[0-3]):[0-5]\d$/.test(settings.tahajjudCustomTime)
            ? settings.tahajjudCustomTime
            : null;

        let tahajjudDate: Date | null = null;
        let tahajjudBody = '';

        if (customTime) {
          tahajjudDate = buildPrayerDate(day, customTime);
          tahajjudBody = tahajjud
            ? `${cityName} · Tanlangan vaqt: ${customTime} (${tahajjud.start} – ${tahajjud.end})`
            : `${cityName} · Tanlangan vaqt: ${customTime}`;
        } else if (tahajjud) {
          const fajrDate = buildPrayerDate(day, day.timings.Fajr);
          const offsetMin =
            settings.tahajjudReminderOffset === 0
              ? Math.round(tahajjud.nightDurationMin / 3)
              : settings.tahajjudReminderOffset;
          tahajjudDate = new Date(fajrDate.getTime() - offsetMin * 60 * 1000);
          tahajjudBody = `${cityName} · Tun oxirgi uchdan biri: ${tahajjud.start} – ${tahajjud.end}`;
        }

        if (tahajjudDate && tahajjudDate.getTime() > nowMs + 5000) {
          const soundKey = settings.tahajjudSound ?? 'alarm';
          const tSound = mapTahajjudSound(soundKey);
          try {
            if (useNative) {
              await scheduleNativeAlarm({
                id: `tahajjud-${day.dateKey}`,
                timestamp: tahajjudDate.getTime(),
                title: 'Tahajjud vaqti',
                body: tahajjudBody,
                soundName: tSound.rawName,
                mode: 'alarm',
                vibrate: true,
                loop: tSound.loop,
                fullScreen: true,
              });
            } else {
              await Notifications.scheduleNotificationAsync({
                identifier: `tahajjud-${day.dateKey}-w1`,
                content: {
                  title: 'Tahajjud vaqti',
                  body: tahajjudBody,
                  ...(tSound.sound ? { sound: tSound.sound } : { sound: false }),
                  color: '#818CF8',
                  priority: Notifications.AndroidNotificationPriority.HIGH,
                  sticky: true,
                  autoDismiss: true,
                  categoryIdentifier: TAHAJJUD_ALARM_CATEGORY,
                  data: {
                    type: 'tahajjud',
                    dateKey: day.dateKey,
                    sound: soundKey,
                  },
                },
                trigger: {
                  type: Notifications.SchedulableTriggerInputTypes.DATE,
                  date: tahajjudDate,
                  channelId: tSound.channelId,
                  delivery: 'alarmClock',
                },
              });
            }
            scheduledCount++;
          } catch (err) {
            console.warn('[Mavqit] Failed to schedule Tahajjud alarm:', day.dateKey, err);
          }
        }
      }

      // 3. Juma reminder (1 hour before Friday Dhuhr)
      if (settings.jumaReminderEnabled && day.weekdayIndex === 5) {
        const dhuhrDate = buildPrayerDate(day, day.timings.Dhuhr);
        const jumaDate = new Date(dhuhrDate.getTime() - 60 * 60 * 1000);
        if (jumaDate.getTime() > nowMs + 5000) {
          try {
            if (useNative) {
              await scheduleNativeAlarm({
                id: `juma-${day.dateKey}`,
                timestamp: jumaDate.getTime(),
                title: 'Juma muborak!',
                body: `Juma namoziga 1 soat qoldi (${day.timings.Dhuhr}). Kahf surasi va salavotni unutmang.`,
                soundName: 'notif_soft',
                mode: 'reminder',
                vibrate: true,
                loop: false,
                fullScreen: false,
              });
            } else {
              await Notifications.scheduleNotificationAsync({
                identifier: `juma-${day.dateKey}`,
                content: {
                  title: 'Juma muborak!',
                  body: `Juma namoziga 1 soat qoldi (${day.timings.Dhuhr}). Kahf surasi va salavotni unutmang.`,
                  sound: 'notif_soft.ogg',
                  color: '#34D399',
                  priority: Notifications.AndroidNotificationPriority.HIGH,
                  data: { type: 'juma', dateKey: day.dateKey },
                },
                trigger: {
                  type: Notifications.SchedulableTriggerInputTypes.DATE,
                  date: jumaDate,
                  channelId: REMINDER_CHANNEL_ID,
                  delivery: 'alarmClock',
                },
              });
            }
            scheduledCount++;
          } catch (err) {
            console.warn('[Mavqit] Failed to schedule Juma reminder:', err);
          }
        }
      }

      // 4. Saharlik / Fasting day reminder (30 min before Fajr on Ramadan/Sunnah days)
      if (settings.fastingReminderEnabled) {
        const fInfo = getFastingDayInfo(day);
        if (fInfo) {
          const fajrDate = buildPrayerDate(day, day.timings.Fajr);
          const saharDate = new Date(fajrDate.getTime() - 30 * 60 * 1000);
          if (saharDate.getTime() > nowMs + 5000) {
            try {
              if (useNative) {
                await scheduleNativeAlarm({
                  id: `fasting-${day.dateKey}`,
                  timestamp: saharDate.getTime(),
                  title: `Saharlik eslatmasi · ${fInfo.label}`,
                  body: `Saharlik tugashiga 30 daqiqa qoldi (Bomdod: ${day.timings.Fajr}).`,
                  soundName: 'notif_soft',
                  mode: 'reminder',
                  vibrate: true,
                  loop: false,
                  fullScreen: false,
                });
              } else {
                await Notifications.scheduleNotificationAsync({
                  identifier: `fasting-${day.dateKey}`,
                  content: {
                    title: `Saharlik eslatmasi · ${fInfo.label}`,
                    body: `Saharlik tugashiga 30 daqiqa qoldi (Bomdod: ${day.timings.Fajr}).`,
                    sound: 'notif_soft.ogg',
                    color: '#E5B94C',
                    priority: Notifications.AndroidNotificationPriority.HIGH,
                    data: { type: 'fasting', dateKey: day.dateKey },
                  },
                  trigger: {
                    type: Notifications.SchedulableTriggerInputTypes.DATE,
                    date: saharDate,
                    channelId: REMINDER_CHANNEL_ID,
                    delivery: 'alarmClock',
                  },
                });
              }
              scheduledCount++;
            } catch (err) {
              console.warn('[Mavqit] Failed to schedule Saharlik reminder:', err);
            }
          }
        }
      }
    }

    return scheduledCount;
  } catch (err) {
    console.warn('[Mavqit] schedulePrayerNotifications error:', err);
    return 0;
  }
}

/**
 * Serialized scheduler so rapid settings changes never cancel each other's alarms.
 */
export function schedulePrayerNotifications(
  days: DayPrayerTimes[],
  settings: AppSettings,
  cityName: string
): Promise<number> {
  const gen = ++scheduleGen;
  scheduleQueue = scheduleQueue
    .catch(() => 0)
    .then(() => runSchedulePrayerNotifications(days, settings, cityName, gen));
  return scheduleQueue;
}

export async function cancelTahajjudBackupWaves(dateKey?: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    if (isNativeAlarmAvailable()) {
      await stopRingingAlarm();
      if (dateKey) {
        await cancelNativeAlarm(`tahajjud-${dateKey}`);
      }
    }
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const targetPrefix = dateKey ? `tahajjud-${dateKey}-w` : 'tahajjud-';

    for (const req of scheduled) {
      const id = req.identifier;
      const isTestWave = id.startsWith('test-alarm-w');
      const isTargetTahajjud = dateKey
        ? id.startsWith(targetPrefix)
        : id.startsWith(targetPrefix) && !id.endsWith('-w1');
      if (isTestWave || isTargetTahajjud) {
        try {
          await Notifications.cancelScheduledNotificationAsync(id);
        } catch {
          // Ignore individual cancel failure
        }
      }
    }

    await Notifications.dismissAllNotificationsAsync();
  } catch {
    // Ignore errors when cleaning up waves
  }
}

const handledResponseIds = new Set<string>();

function handleNotificationResponse(
  response: Notifications.NotificationResponse,
  onCheckinApplied?: () => void
): void {
  const req = response.notification.request;
  const responseKey = `${req.identifier}:${response.actionIdentifier}`;
  if (handledResponseIds.has(responseKey)) return;
  handledResponseIds.add(responseKey);

  const data = req.content.data as Record<string, unknown> | undefined;
  const actionId = response.actionIdentifier;
  const isAlarmType = data?.type === 'tahajjud' || data?.type === 'test-alarm';
  const isStopAction = actionId === STOP_ALARM_ACTION_ID;

  if (actionId === CHECKIN_YES_ACTION_ID || actionId === CHECKIN_NO_ACTION_ID) {
    const dateKey = typeof data?.dateKey === 'string' ? data.dateKey : '';
    const prayerKey = typeof data?.prayerKey === 'string' ? data.prayerKey : '';
    const status = actionId === CHECKIN_YES_ACTION_ID ? 'yes' : 'no';
    if (dateKey && prayerKey) {
      void applyNativeCheckins([{ dateKey, prayerKey, status }]).then((changed) => {
        if (changed) onCheckinApplied?.();
      });
    }
    void Notifications.dismissNotificationAsync(req.identifier).catch(() => {});
    return;
  }

  if (isStopAction || isAlarmType) {
    const dateKey = typeof data?.dateKey === 'string' ? data.dateKey : undefined;
    void cancelTahajjudBackupWaves(dateKey);
    void Notifications.dismissNotificationAsync(req.identifier).catch(() => {});
  }
}

export function setupAlarmResponseListener(
  onCheckinApplied?: () => void
): () => void {
  if (Platform.OS === 'web') return () => {};
  configureNotifications();
  const sub = Notifications.addNotificationResponseReceivedListener((response) => {
    handleNotificationResponse(response, onCheckinApplied);
  });
  void Notifications.getLastNotificationResponseAsync()
    .then((last) => {
      if (last) handleNotificationResponse(last, onCheckinApplied);
    })
    .catch(() => {});
  return () => {
    sub.remove();
  };
}

function extractTriggerTimestamp(trigger: Notifications.NotificationTrigger): number | null {
  if (!trigger || typeof trigger !== 'object' || !('type' in trigger)) return null;
  if (trigger.type === 'date') {
    const t = trigger as { value?: number; timestamp?: number; date?: number | Date };
    if (typeof t.value === 'number') return t.value;
    if (typeof t.timestamp === 'number') return t.timestamp;
    if (typeof t.date === 'number') return t.date;
    if (t.date instanceof Date) return t.date.getTime();
  }
  return null;
}

function formatHHMM(ts: number): string {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function labelFromAlarmId(id: string, fallbackTitle: string): string {
  if (id.startsWith('tahajjud-')) return 'Tahajjud';
  if (id.startsWith('juma-')) return 'Juma';
  if (id.startsWith('fasting-')) return 'Saharlik';
  if (id.startsWith('test-alarm')) return 'Budilnik testi';
  if (id.startsWith('test-notif')) return 'Sinov';
  if (id.startsWith('prayer-')) {
    const parts = id.split('-');
    const pk = parts[parts.length - 1] as NotifiablePrayerKey;
    return PRAYER_NAMES_UZ[pk] ?? fallbackTitle;
  }
  if (id.startsWith('pre-')) {
    const parts = id.split('-');
    const pk = parts[parts.length - 1] as NotifiablePrayerKey;
    const base = PRAYER_NAMES_UZ[pk] ?? 'Namoz';
    return `${base} (oldin)`;
  }
  if (id.startsWith('checkin-')) {
    const parts = id.split('-');
    const pk = parts[parts.length - 1] as NotifiablePrayerKey;
    const base = PRAYER_NAMES_UZ[pk] ?? 'Namoz';
    return `${base} (nazorat)`;
  }
  return fallbackTitle;
}

export async function getScheduledAlarmSummary(): Promise<{
  total: number;
  nextSummary: string | null;
}> {
  if (Platform.OS === 'web') return { total: 0, nextSummary: null };
  try {
    const now = Date.now();
    const merged: Array<{ ts: number; label: string; isCheckin: boolean }> = [];

    if (isNativeAlarmAvailable()) {
      const nativeList = await getScheduledNativeAlarms();
      for (const a of nativeList) {
        if (a.timestamp > now - 1000) {
          merged.push({
            ts: a.timestamp,
            label: labelFromAlarmId(a.id, a.title),
            isCheckin: a.id.startsWith('checkin-'),
          });
        }
      }
    }

    const all = await Notifications.getAllScheduledNotificationsAsync();
    for (const req of all) {
      const data = req.content.data as Record<string, unknown> | undefined;
      const ts = extractTriggerTimestamp(req.trigger);
      if (!ts || ts <= now - 1000) continue;

      let label: string;
      const isCheckin = data?.type === 'checkin';
      if (data?.type === 'tahajjud') {
        label = 'Tahajjud';
      } else if (data?.type === 'juma') {
        label = 'Juma';
      } else if (data?.type === 'fasting') {
        label = 'Saharlik';
      } else if (data?.type === 'test-alarm') {
        label = 'Uyg‘otgich testi';
      } else if (typeof data?.prayerKey === 'string') {
        const pk = data.prayerKey as NotifiablePrayerKey;
        const base = PRAYER_NAMES_UZ[pk] ?? 'Namoz';
        label =
          data?.type === 'reminder'
            ? `${base} (oldin)`
            : isCheckin
              ? `${base} (nazorat)`
              : base;
      } else {
        label = req.content.title ?? 'Eslatma';
      }

      merged.push({ ts, label, isCheckin });
    }

    merged.sort((a, b) => a.ts - b.ts);
    const first = merged.find((item) => !item.isCheckin) ?? merged[0] ?? null;

    return {
      total: merged.length,
      nextSummary: first
        ? `Keyingi: ${first.label} · ${formatHHMM(first.ts)}`
        : null,
    };
  } catch {
    return { total: 0, nextSummary: null };
  }
}

export async function sendTestNotification(cityName: string): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const granted = await requestNotificationPermission();
  if (!granted) return false;

  try {
    if (isNativeAlarmAvailable()) {
      await cancelNativeAlarm('test-notif-w1').catch(() => {});
      return await scheduleNativeAlarm({
        id: 'test-notif-w1',
        timestamp: Date.now() + 3_000,
        title: 'Mavqit · Sinov',
        body: `${cityName} uchun bildirishnomalar muvaffaqiyatli ishlayapti.`,
        soundName: 'notif_chime',
        mode: 'prayer',
        vibrate: true,
        loop: false,
        fullScreen: false,
      });
    }

    await Notifications.cancelScheduledNotificationAsync('test-notif-w1').catch(() => {});
    await Notifications.scheduleNotificationAsync({
      identifier: 'test-notif-w1',
      content: {
        title: 'Mavqit · Sinov',
        body: `${cityName} uchun bildirishnomalar muvaffaqiyatli ishlayapti.`,
        sound: 'notif_chime.ogg',
        color: '#065F46',
        priority: Notifications.AndroidNotificationPriority.HIGH,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 3,
        channelId: CHIME_CHANNEL_ID,
      },
    });
    return true;
  } catch {
    return false;
  }
}

export async function sendClosedScreenAlarmTest(cityName: string): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const granted = await requestNotificationPermission();
  if (!granted) return false;

  try {
    if (isNativeAlarmAvailable()) {
      await cancelNativeAlarm('test-alarm-w1').catch(() => {});
      return await scheduleNativeAlarm({
        id: 'test-alarm-w1',
        timestamp: Date.now() + 10_000,
        title: 'Mavqit · Budilnik testi',
        body: `${cityName} · Tungi aniq budilnik muvaffaqiyatli ishladi!`,
        soundName: 'alarm_clock',
        mode: 'alarm',
        vibrate: true,
        loop: true,
        fullScreen: true,
      });
    }

    await Notifications.cancelScheduledNotificationAsync('test-alarm-w1').catch(() => {});
    await Notifications.scheduleNotificationAsync({
      identifier: 'test-alarm-w1',
      content: {
        title: 'Mavqit · Budilnik testi',
        body: `${cityName} · Tungi aniq budilnik muvaffaqiyatli ishladi!`,
        sound: 'alarm_clock.mp3',
        color: '#818CF8',
        priority: Notifications.AndroidNotificationPriority.HIGH,
        sticky: true,
        autoDismiss: true,
        categoryIdentifier: TAHAJJUD_ALARM_CATEGORY,
        data: { type: 'test-alarm', wave: 1 },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(Date.now() + 10_000),
        channelId: TAHAJJUD_ALARM_CHANNEL_ID,
        delivery: 'alarmClock',
      },
    });
    return true;
  } catch {
    return false;
  }
}

export async function openExactAlarmSettings(): Promise<void> {
  if (Platform.OS !== 'android') {
    await Linking.openSettings().catch(() => {});
    return;
  }
  try {
    await Linking.sendIntent('android.settings.REQUEST_SCHEDULE_EXACT_ALARM');
  } catch {
    await Linking.openSettings().catch(() => {});
  }
}

export async function openBatteryOptimizationSettings(): Promise<void> {
  if (Platform.OS !== 'android') {
    await Linking.openSettings().catch(() => {});
    return;
  }
  try {
    await Linking.sendIntent('android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS');
  } catch {
    await Linking.openSettings().catch(() => {});
  }
}

export async function openAppNotificationSettings(): Promise<void> {
  await Linking.openSettings().catch(() => {});
}
