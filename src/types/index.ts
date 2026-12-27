export type PrayerKey = 'Fajr' | 'Sunrise' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';

export type NotifiablePrayerKey = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';

export interface City {
  id: string;
  name: string;
  uzName: string;
  country: string;
  admin1?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  aliases?: string[];
  isCurated?: boolean;
  isUzbekistan?: boolean;
}

export interface DayPrayerTimes {
  dateKey: string; // YYYY-MM-DD
  gregorianDay: number;
  gregorianMonth: number; // 1..12
  gregorianYear: number;
  weekdayIndex: number; // 0 = Sunday .. 6 = Saturday
  hijriDay: number;
  hijriMonthNumber: number; // 1..12
  hijriYear: number;
  hijriMonthName?: string;
  timings: Record<PrayerKey, string>; // HH:MM (24h)
  source: 'islomuz' | 'aladhan' | 'offline';
}

export type AdhanSoundKey = 'modern' | 'makkah' | 'madinah';

export type PrayerAlertMode = 'alarm' | 'adhan' | 'drop' | 'chime' | 'soft' | 'vibrate' | 'silent';

export type PrayerCheckStatus = 'yes' | 'no' | null;

export type PreReminderMinutes = 0 | 5 | 10 | 15 | 30;

export type TahajjudReminderOffset = 0 | 30 | 45 | 60;

export type TahajjudSoundKey = 'alarm' | 'adhan' | 'chime' | 'vibrate';

export interface AppSettings {
  themeMode: 'light' | 'dark';
  school: 1 | 0; // 1 = Hanafiy (default), 0 = Shafi'iy
  method: number; // 3 = Muslim World League (default)
  notificationsEnabled: boolean;
  prayerNotifications: Record<NotifiablePrayerKey, boolean>;
  prayerAlertModes: Record<NotifiablePrayerKey, PrayerAlertMode>;
  preReminderMinutes: PreReminderMinutes;
  tahajjudReminderEnabled: boolean;
  tahajjudReminderOffset: TahajjudReminderOffset; // 0 = exact last third start
  tahajjudCustomTime: string | null; // "HH:MM" override, or null for automatic
  tahajjudSound: TahajjudSoundKey;
  jumaReminderEnabled: boolean;
  fastingReminderEnabled: boolean;
  postPrayerCheckEnabled: boolean;
  livePrayerBarEnabled: boolean;
  islomUzDefaultApplied?: boolean;
  adhanSound: AdhanSoundKey;
  tasbihSound: boolean;
  tasbihHaptic: boolean;
}

export type DuaCategory = 'tonggi' | 'kechki' | 'namoz' | 'uyqu' | 'kundalik';

export interface DuaItem {
  id: string;
  category: DuaCategory;
  title: string;
  arabic: string;
  transliteration: string;
  meaning: string;
  repeatCount: number;
  source: string;
}

export interface TasbihPreset {
  id: string;
  title: string;
  arabic: string;
  meaning: string;
  defaultTarget: number;
}

export interface IslamicEvent {
  id: string;
  hijriMonth: number;
  hijriDay: number;
  title: string;
  description: string;
  isMajor?: boolean;
}

export interface NextPrayerInfo {
  currentKey: PrayerKey;
  nextKey: PrayerKey;
  nextName: string;
  nextTime: string;
  isTomorrow: boolean;
  remainingSeconds: number;
  remainingFormatted: string; // HH:MM:SS
  progress: number; // 0..1
}

export interface CalculationMethodOption {
  id: number;
  name: string;
  shortName: string;
  description: string;
}
