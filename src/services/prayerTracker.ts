import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeCheckinEntry } from '../../modules/mavqit-alarm';
import { NOTIFIABLE_PRAYERS } from '../data/islamicDates';
import { NotifiablePrayerKey, PrayerCheckStatus } from '../types';
import { formatDateKey } from './prayerApi';
import { readJSON, STORAGE_KEYS, writeJSON } from './storage';

export type DayPrayerStatusMap = Record<NotifiablePrayerKey, PrayerCheckStatus>;
export type QazoCounts = Record<NotifiablePrayerKey, number>;

export const EMPTY_DAY_STATUS: DayPrayerStatusMap = {
  Fajr: null,
  Dhuhr: null,
  Asr: null,
  Maghrib: null,
  Isha: null,
};

export const EMPTY_QAZO: QazoCounts = {
  Fajr: 0,
  Dhuhr: 0,
  Asr: 0,
  Maghrib: 0,
  Isha: 0,
};

const WEEKDAY_SHORT_2 = ['Ya', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh'];
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const NOTIFIABLE_SET = new Set<string>(NOTIFIABLE_PRAYERS);

/**
 * Backward compatible with legacy boolean storage (true -> 'yes').
 */
export function normalizePrayerStatus(val: unknown): PrayerCheckStatus {
  if (val === true || val === 'yes') return 'yes';
  if (val === 'no') return 'no';
  return null;
}

export function normalizeDayStatusMap(raw: unknown): DayPrayerStatusMap {
  if (!raw || typeof raw !== 'object') {
    return { ...EMPTY_DAY_STATUS };
  }
  const obj = raw as Record<string, unknown>;
  return {
    Fajr: normalizePrayerStatus(obj.Fajr),
    Dhuhr: normalizePrayerStatus(obj.Dhuhr),
    Asr: normalizePrayerStatus(obj.Asr),
    Maghrib: normalizePrayerStatus(obj.Maghrib),
    Isha: normalizePrayerStatus(obj.Isha),
  };
}

export async function readDayPrayerStatuses(dateKey: string): Promise<DayPrayerStatusMap> {
  const raw = await readJSON<unknown>(STORAGE_KEYS.PRAYED_PREFIX + dateKey, null);
  return normalizeDayStatusMap(raw);
}

export async function writeDayPrayerStatuses(
  dateKey: string,
  map: DayPrayerStatusMap
): Promise<void> {
  await writeJSON(STORAGE_KEYS.PRAYED_PREFIX + dateKey, map);
}

export async function readQazoCounts(): Promise<QazoCounts> {
  const raw = await readJSON<unknown>(STORAGE_KEYS.QAZO_COUNTS, null);
  if (!raw || typeof raw !== 'object') return { ...EMPTY_QAZO };
  const obj = raw as Record<string, unknown>;
  const safeInt = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.min(99999, Math.floor(v)) : 0;
  return {
    Fajr: safeInt(obj.Fajr),
    Dhuhr: safeInt(obj.Dhuhr),
    Asr: safeInt(obj.Asr),
    Maghrib: safeInt(obj.Maghrib),
    Isha: safeInt(obj.Isha),
  };
}

export async function writeQazoCounts(counts: QazoCounts): Promise<void> {
  await writeJSON(STORAGE_KEYS.QAZO_COUNTS, counts);
}

/**
 * Applies native notification shade check-in responses (Ha / Yo'q),
 * keeping Qazo counts deduplicated when transitioning to/from 'no'.
 */
export async function applyNativeCheckins(entries: NativeCheckinEntry[]): Promise<boolean> {
  if (!Array.isArray(entries) || entries.length === 0) return false;

  const grouped = new Map<string, Array<{ prayerKey: NotifiablePrayerKey; status: 'yes' | 'no' }>>();
  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') continue;
    if (typeof entry.dateKey !== 'string' || !DATE_KEY_RE.test(entry.dateKey)) continue;
    if (typeof entry.prayerKey !== 'string' || !NOTIFIABLE_SET.has(entry.prayerKey)) continue;
    const status = entry.status === 'yes' ? 'yes' : entry.status === 'no' ? 'no' : null;
    if (!status) continue;
    const pk = entry.prayerKey as NotifiablePrayerKey;
    const list = grouped.get(entry.dateKey) ?? [];
    list.push({ prayerKey: pk, status });
    grouped.set(entry.dateKey, list);
  }

  if (grouped.size === 0) return false;

  let anyChanged = false;
  let qazoChanged = false;
  const qazo = await readQazoCounts();

  for (const [dateKey, items] of grouped.entries()) {
    const dayMap = await readDayPrayerStatuses(dateKey);
    let dayChanged = false;

    for (const { prayerKey, status } of items) {
      const prev = dayMap[prayerKey];
      if (prev === status) continue;

      dayMap[prayerKey] = status;
      dayChanged = true;
      anyChanged = true;

      if (prev !== 'no' && status === 'no') {
        qazo[prayerKey] = qazo[prayerKey] + 1;
        qazoChanged = true;
      } else if (prev === 'no' && status === 'yes') {
        qazo[prayerKey] = Math.max(0, qazo[prayerKey] - 1);
        qazoChanged = true;
      }
    }

    if (dayChanged) {
      await writeDayPrayerStatuses(dateKey, dayMap);
    }
  }

  if (qazoChanged) {
    await writeQazoCounts(qazo);
  }

  return anyChanged;
}

export interface TrackerHistoryDay {
  dateKey: string;
  label: string;
  isToday: boolean;
  statuses: DayPrayerStatusMap;
}

/**
 * Loads the last 7 days for the heatmap and computes the real full-5/5 streak
 * from up to 60 days of local AsyncStorage history using a single multiGet call.
 */
export async function loadTrackerHistory(today: Date): Promise<{
  last7: TrackerHistoryDay[];
  streak: number;
}> {
  const DAYS_BACK = 60;
  const baseDates: Array<{ date: Date; dateKey: string; storageKey: string }> = [];
  for (let offset = 0; offset < DAYS_BACK; offset++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
    const dk = formatDateKey(d);
    baseDates.push({
      date: d,
      dateKey: dk,
      storageKey: STORAGE_KEYS.PRAYED_PREFIX + dk,
    });
  }

  let pairs: ReadonlyArray<readonly [string, string | null]> = [];
  try {
    pairs = await AsyncStorage.multiGet(baseDates.map((b) => b.storageKey));
  } catch {
    pairs = [];
  }

  const mapByKey = new Map<string, DayPrayerStatusMap>();
  for (const [k, raw] of pairs) {
    if (!raw) continue;
    try {
      mapByKey.set(k, normalizeDayStatusMap(JSON.parse(raw)));
    } catch {
      // Ignore corrupt entry
    }
  }

  const getMap = (storageKey: string): DayPrayerStatusMap =>
    mapByKey.get(storageKey) ?? { ...EMPTY_DAY_STATUS };

  const last7: TrackerHistoryDay[] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const item = baseDates[offset];
    last7.push({
      dateKey: item.dateKey,
      label: WEEKDAY_SHORT_2[item.date.getDay()] ?? '',
      isToday: offset === 0,
      statuses: getMap(item.storageKey),
    });
  }

  const isFull = (m: DayPrayerStatusMap) =>
    NOTIFIABLE_PRAYERS.every((pk) => m[pk] === 'yes');

  let streak = 0;
  const todayFull = isFull(getMap(baseDates[0].storageKey));
  const startOffset = todayFull ? 0 : 1;
  for (let offset = startOffset; offset < DAYS_BACK; offset++) {
    if (isFull(getMap(baseDates[offset].storageKey))) {
      streak++;
    } else {
      break;
    }
  }

  return { last7, streak };
}
