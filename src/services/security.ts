import {
  AppSettings,
  City,
  PrayerAlertMode,
  PreReminderMinutes,
  TahajjudReminderOffset,
  TahajjudSoundKey,
} from '../types';

export const ALLOWED_API_HOSTS = [
  'api.aladhan.com',
  'namozvaqti.uz',
  'islomapi.uz',
  'geocoding-api.open-meteo.com',
  'www.islamcan.com',
  'api.alquran.cloud',
  'cdn.islamic.network',
] as const;

/**
 * Ensures a URL uses strict HTTPS and belongs to an allowlisted host.
 */
export function isSafeHttpsUrl(
  rawUrl: string,
  allowedHosts: readonly string[] = ALLOWED_API_HOSTS
): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    return allowedHosts.includes(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

/**
 * Validates geographic coordinates against real Earth bounds.
 */
export function isValidCoordinates(lat: unknown, lon: unknown): lat is number {
  if (typeof lat !== 'number' || typeof lon !== 'number') return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return false;
  return lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
}

/**
 * Strips control characters, collapses whitespace, and limits length.
 */
export function sanitizeSearchQuery(raw: string): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/\s+/g, ' ')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, 64);
}

/**
 * Validates a persisted City object read from AsyncStorage.
 */
export function sanitizeCity(raw: unknown): City | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!isValidCoordinates(obj.latitude, obj.longitude)) return null;
  if (typeof obj.id !== 'string' || !obj.id.trim()) return null;
  if (typeof obj.name !== 'string' || !obj.name.trim()) return null;
  if (typeof obj.uzName !== 'string' || !obj.uzName.trim()) return null;

  const tahajjudCustomTime =
    typeof obj.tahajjudCustomTime === 'string' &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(obj.tahajjudCustomTime)
      ? obj.tahajjudCustomTime
      : null;

  return {
    id: obj.id.slice(0, 80),
    name: obj.name.slice(0, 80),
    uzName: obj.uzName.slice(0, 80),
    country: typeof obj.country === 'string' ? obj.country.slice(0, 80) : '',
    admin1: typeof obj.admin1 === 'string' ? obj.admin1.slice(0, 80) : undefined,
    latitude: obj.latitude as number,
    longitude: obj.longitude as number,
    timezone: typeof obj.timezone === 'string' ? obj.timezone.slice(0, 64) : undefined,
    aliases: Array.isArray(obj.aliases)
      ? obj.aliases.filter((a): a is string => typeof a === 'string').slice(0, 10)
      : undefined,
    isCurated: typeof obj.isCurated === 'boolean' ? obj.isCurated : undefined,
    isUzbekistan: typeof obj.isUzbekistan === 'boolean' ? obj.isUzbekistan : undefined,
  };
}

function sanitizeAlertMode(val: unknown, fallback: PrayerAlertMode): PrayerAlertMode {
  if (val === 'tone') return 'chime';
  if (
    val === 'alarm' ||
    val === 'adhan' ||
    val === 'drop' ||
    val === 'chime' ||
    val === 'soft' ||
    val === 'vibrate' ||
    val === 'silent'
  ) {
    return val;
  }
  return fallback;
}

function sanitizeTahajjudSound(val: unknown, fallback: TahajjudSoundKey): TahajjudSoundKey {
  if (val === 'tone') return 'chime';
  if (val === 'alarm' || val === 'adhan' || val === 'chime' || val === 'vibrate') {
    return val;
  }
  return fallback;
}

/**
 * Validates a persisted AppSettings object read from AsyncStorage.
 */
export function sanitizeSettings(raw: unknown, defaults: AppSettings): AppSettings {
  if (!raw || typeof raw !== 'object') return defaults;
  const obj = raw as Record<string, unknown>;

  const school = obj.school === 0 || obj.school === 1 ? obj.school : defaults.school;
  const methodNum =
    obj.method === 99 ||
    (typeof obj.method === 'number' &&
      Number.isInteger(obj.method) &&
      obj.method >= 0 &&
      obj.method <= 23)
      ? obj.method
      : defaults.method;
  const preReminder: PreReminderMinutes =
    obj.preReminderMinutes === 0 ||
    obj.preReminderMinutes === 5 ||
    obj.preReminderMinutes === 10 ||
    obj.preReminderMinutes === 15 ||
    obj.preReminderMinutes === 30
      ? obj.preReminderMinutes
      : defaults.preReminderMinutes;
  const tahajjudOffset: TahajjudReminderOffset =
    obj.tahajjudReminderOffset === 0 ||
    obj.tahajjudReminderOffset === 30 ||
    obj.tahajjudReminderOffset === 45 ||
    obj.tahajjudReminderOffset === 60
      ? obj.tahajjudReminderOffset
      : defaults.tahajjudReminderOffset;
  const adhanSound =
    obj.adhanSound === 'modern' ||
    obj.adhanSound === 'makkah' ||
    obj.adhanSound === 'madinah'
      ? obj.adhanSound
      : obj.adhanSound === 'chime'
      ? 'modern'
      : defaults.adhanSound;
  const themeMode =
    obj.themeMode === 'light' || obj.themeMode === 'dark'
      ? obj.themeMode
      : defaults.themeMode;

  const pn =
    obj.prayerNotifications && typeof obj.prayerNotifications === 'object'
      ? (obj.prayerNotifications as Record<string, unknown>)
      : {};
  const pm =
    obj.prayerAlertModes && typeof obj.prayerAlertModes === 'object'
      ? (obj.prayerAlertModes as Record<string, unknown>)
      : {};

  const tahajjudCustomTime =
    typeof obj.tahajjudCustomTime === 'string' &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(obj.tahajjudCustomTime)
      ? obj.tahajjudCustomTime
      : null;

  return {
    themeMode,
    school,
    method: methodNum,
    notificationsEnabled:
      typeof obj.notificationsEnabled === 'boolean'
        ? obj.notificationsEnabled
        : defaults.notificationsEnabled,
    prayerNotifications: {
      Fajr: typeof pn.Fajr === 'boolean' ? pn.Fajr : defaults.prayerNotifications.Fajr,
      Dhuhr: typeof pn.Dhuhr === 'boolean' ? pn.Dhuhr : defaults.prayerNotifications.Dhuhr,
      Asr: typeof pn.Asr === 'boolean' ? pn.Asr : defaults.prayerNotifications.Asr,
      Maghrib: typeof pn.Maghrib === 'boolean' ? pn.Maghrib : defaults.prayerNotifications.Maghrib,
      Isha: typeof pn.Isha === 'boolean' ? pn.Isha : defaults.prayerNotifications.Isha,
    },
    prayerAlertModes: {
      Fajr: sanitizeAlertMode(pm.Fajr, defaults.prayerAlertModes.Fajr),
      Dhuhr: sanitizeAlertMode(pm.Dhuhr, defaults.prayerAlertModes.Dhuhr),
      Asr: sanitizeAlertMode(pm.Asr, defaults.prayerAlertModes.Asr),
      Maghrib: sanitizeAlertMode(pm.Maghrib, defaults.prayerAlertModes.Maghrib),
      Isha: sanitizeAlertMode(pm.Isha, defaults.prayerAlertModes.Isha),
    },
    preReminderMinutes: preReminder,
    tahajjudReminderEnabled:
      typeof obj.tahajjudReminderEnabled === 'boolean'
        ? obj.tahajjudReminderEnabled
        : defaults.tahajjudReminderEnabled,
    tahajjudReminderOffset: tahajjudOffset,
    tahajjudCustomTime,
    tahajjudSound: sanitizeTahajjudSound(obj.tahajjudSound, defaults.tahajjudSound),
    jumaReminderEnabled:
      typeof obj.jumaReminderEnabled === 'boolean'
        ? obj.jumaReminderEnabled
        : defaults.jumaReminderEnabled,
    fastingReminderEnabled:
      typeof obj.fastingReminderEnabled === 'boolean'
        ? obj.fastingReminderEnabled
        : defaults.fastingReminderEnabled,
    postPrayerCheckEnabled:
      typeof obj.postPrayerCheckEnabled === 'boolean'
        ? obj.postPrayerCheckEnabled
        : defaults.postPrayerCheckEnabled,
    livePrayerBarEnabled:
      typeof obj.livePrayerBarEnabled === 'boolean'
        ? obj.livePrayerBarEnabled
        : defaults.livePrayerBarEnabled,
    islomUzDefaultApplied: obj.islomUzDefaultApplied === true,
    adhanSound,
    tasbihSound:
      typeof obj.tasbihSound === 'boolean' ? obj.tasbihSound : defaults.tasbihSound,
    tasbihHaptic:
      typeof obj.tasbihHaptic === 'boolean' ? obj.tasbihHaptic : defaults.tasbihHaptic,
  };
}
