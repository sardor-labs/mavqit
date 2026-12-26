import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from 'adhan';
import { CURATED_CITIES } from '../data/cities';
import { PRAYER_NAMES_UZ, PRAYER_ORDER } from '../data/islamicDates';
import { City, DayPrayerTimes, NextPrayerInfo, PrayerKey } from '../types';
import { readJSON, STORAGE_KEYS, writeJSON } from './storage';
import { isSafeHttpsUrl, isValidCoordinates } from './security';

const UZ_OFFICIAL_SLUGS = new Set<string>([
  'andijon', 'angren', 'asaka', 'bekobod', 'bogdod', 'boka', 'boyovut', 'boysun',
  'buxoro', 'chortoq', 'chust', 'dehqonobod', 'denov', 'dostlik', 'fargona', 'forish',
  'gallaorol', 'gazalkent', 'gazli', 'gijduvon', 'guliston', 'guzor', 'hazorasp', 'ishtixon',
  'jizzax', 'jondor', 'kattaqorgon', 'konimex', 'margilon', 'marhamat', 'mirbozor', 'moynoq',
  'muborak', 'namangan', 'navoiy', 'nukus', 'nurafshon', 'nurota', 'olmaliq', 'oltiariq',
  'parkent', 'paxtaobod', 'paytug', 'piskent', 'pop1', 'qarshi', 'qongirot', 'qoqon',
  'qorakol', 'quva', 'rishton', 'samarqand', 'sardoba', 'shahrisabz', 'shahrixon', 'sherobod',
  'shorchi', 'shovot', 'sirdaryo', 'taxtakopir', 'termiz', 'tortkol', 'toshkent', 'uchqorgon',
  'uchquduq', 'urganch', 'urgut', 'xiva', 'xojaobod', 'xonobod', 'xonqa', 'yangibozor',
  'yangiyol', 'zarafshon', 'zomin',
]);

const UZ_SLUG_ALIASES: Record<string, string> = {
  tashkent: 'toshkent',
  samarkand: 'samarqand',
  bukhara: 'buxoro',
  andijan: 'andijon',
  fergana: 'fargona',
  kokand: 'qoqon',
  margilan: 'margilon',
  termez: 'termiz',
  urgench: 'urganch',
  khiva: 'xiva',
  navoi: 'navoiy',
  jizzakh: 'jizzax',
  gulistan: 'guliston',
  almalyk: 'olmaliq',
  chirchiq: 'toshkent',
  chirchik: 'toshkent',
  pop: 'pop1',
  karshi: 'qarshi',
  shakhrisabz: 'shahrisabz',
};

function normalizeSlugKey(str: string): string {
  return str
    .toLowerCase()
    .replace(/['‘’`ʻʼ´]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function haversineKmSimple(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function resolveUzbekistanSlug(city: City): string | null {
  const candidates = [city.uzName, city.name, ...(city.aliases ?? [])];
  for (const raw of candidates) {
    const key = normalizeSlugKey(raw);
    if (!key) continue;
    if (UZ_OFFICIAL_SLUGS.has(key)) return key;
    if (UZ_SLUG_ALIASES[key]) return UZ_SLUG_ALIASES[key];
  }

  // Fallback for GPS-detected locations inside Uzbekistan bounding box
  const inUzBounds =
    city.isUzbekistan ||
    (city.latitude >= 37 &&
      city.latitude <= 45.6 &&
      city.longitude >= 55.9 &&
      city.longitude <= 73.2);

  if (inUzBounds) {
    let bestSlug: string | null = null;
    let bestDist = Infinity;
    for (const c of CURATED_CITIES) {
      if (!c.isUzbekistan) continue;
      const d = haversineKmSimple(city.latitude, city.longitude, c.latitude, c.longitude);
      if (d < bestDist) {
        bestDist = d;
        const k = normalizeSlugKey(c.uzName);
        bestSlug = UZ_OFFICIAL_SLUGS.has(k) ? k : UZ_SLUG_ALIASES[k] ?? null;
      }
    }
    if (bestSlug && bestDist <= 35) {
      return bestSlug;
    }
  }

  return null;
}

async function fetchNamozvaqtiMonth(
  slug: string,
  year: number,
  month: number
): Promise<DayPrayerTimes[] | null> {
  // namozvaqti.uz/oylik/{month}/{slug} serves the current year's official taqvim table
  if (year !== new Date().getFullYear()) return null;

  const url = `https://namozvaqti.uz/oylik/${month}/${encodeURIComponent(slug)}`;
  if (!isSafeHttpsUrl(url, ['namozvaqti.uz'])) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mavqit/3.2' },
    });
    if (!res.ok) return null;

    const html = await res.text();
    const rowMatches = html.match(/<tr[^>]*>[\s\S]*?<\/tr>/gi);
    if (!rowMatches) return null;

    const days: DayPrayerTimes[] = [];
    const seenDays = new Set<number>();

    for (const rowHtml of rowMatches) {
      const clean = rowHtml
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      const m = clean.match(
        /^(\d{1,2})\s+\S+\s+(\d{2}:\d{2})\s+(\d{2}:\d{2})\s+(\d{2}:\d{2})\s+(\d{2}:\d{2})\s+(\d{2}:\d{2})\s+(\d{2}:\d{2})(?:\s+(\d{1,2}))?/
      );
      if (!m) continue;

      const gDay = parseInt(m[1], 10);
      if (gDay < 1 || gDay > 31 || seenDays.has(gDay)) continue;
      seenDays.add(gDay);

      const dateObj = new Date(year, month - 1, gDay);
      const offlineHijri = getOfflineHijriDate(dateObj);
      const parsedQamar = m[8] ? parseInt(m[8], 10) : 0;
      const hijriDay =
        parsedQamar >= 1 && parsedQamar <= 30 ? parsedQamar : offlineHijri.day;

      days.push({
        dateKey: `${year}-${String(month).padStart(2, '0')}-${String(gDay).padStart(2, '0')}`,
        gregorianDay: gDay,
        gregorianMonth: month,
        gregorianYear: year,
        weekdayIndex: dateObj.getDay(),
        hijriDay,
        hijriMonthNumber: offlineHijri.month,
        hijriYear: offlineHijri.year,
        timings: {
          Fajr: sanitizeTime(m[2]),
          Sunrise: sanitizeTime(m[3]),
          Dhuhr: sanitizeTime(m[4]),
          Asr: sanitizeTime(m[5]),
          Maghrib: sanitizeTime(m[6]),
          Isha: sanitizeTime(m[7]),
        },
        source: 'islomuz',
      });
    }

    if (days.length < 28) return null;
    days.sort((a, b) => a.gregorianDay - b.gregorianDay);
    return days;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Strip timezone offset suffix such as "05:51 (+05)" -> "05:51".
 */
export function sanitizeTime(raw: string): string {
  if (!raw) return '00:00';
  const cleaned = raw.replace(/\s*\(.*\)$/, '').trim();
  const match = cleaned.match(/(\d{1,2}):(\d{2})/);
  if (!match) return '00:00';
  const h = match[1].padStart(2, '0');
  const m = match[2];
  return `${h}:${m}`;
}

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatTimeHHMM(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10) || 0);
  return h * 60 + m;
}

export function minutesToHHMM(totalMinutes: number): string {
  const norm = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60);
  const m = norm % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export interface TahajjudInfo {
  start: string; // HH:MM — Last third of night starts
  end: string; // HH:MM — Fajr time
  midnight: string; // HH:MM — Islamic midnight (halfway Maghrib -> Fajr)
  nightDurationMin: number;
}

/**
 * Calculates Islamic midnight and Tahajjud (last third of the night)
 * from today's Maghrib to tomorrow's Fajr (falling back to today's Fajr).
 */
export function getTahajjudInfo(
  today: DayPrayerTimes | null,
  tomorrow: DayPrayerTimes | null
): TahajjudInfo | null {
  if (!today) return null;
  const maghribMin = parseTimeToMinutes(today.timings.Maghrib);
  const fajrStr = tomorrow?.timings.Fajr ?? today.timings.Fajr;
  const fajrMin = parseTimeToMinutes(fajrStr);
  const nightMin = (fajrMin - maghribMin + 1440) % 1440;
  if (nightMin <= 0) return null;

  const midnightMin = (maghribMin + Math.round(nightMin / 2)) % 1440;
  const lastThirdMin = (maghribMin + Math.round((nightMin * 2) / 3)) % 1440;

  return {
    start: minutesToHHMM(lastThirdMin),
    end: fajrStr,
    midnight: minutesToHHMM(midnightMin),
    nightDurationMin: nightMin,
  };
}

function parseTimeToDate(baseDate: Date, hhmm: string): Date {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10) || 0);
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), h, m, 0, 0);
  return d;
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  const s = clamped % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

function getAdhanParams(methodId: number, school: 1 | 0) {
  let params;
  switch (methodId) {
    case 2:
      params = CalculationMethod.NorthAmerica();
      break;
    case 4:
      params = CalculationMethod.UmmAlQura();
      break;
    case 5:
      params = CalculationMethod.Egyptian();
      break;
    case 13:
      params = CalculationMethod.Turkey();
      break;
    case 14:
      // Russia/CIS approximation (Fajr 16°, Isha 15°)
      params = CalculationMethod.MuslimWorldLeague();
      params.fajrAngle = 16;
      params.ishaAngle = 15;
      break;
    case 99:
      // Islom.uz / O'zbekiston Musulmonlari Idorasi official parameters
      params = CalculationMethod.Other();
      params.fajrAngle = 15.5;
      params.ishaAngle = 15.0;
      params.adjustments.dhuhr = 5;
      params.adjustments.maghrib = 1;
      break;
    case 3:
    default:
      params = CalculationMethod.MuslimWorldLeague();
      break;
  }
  params.madhab = school === 1 ? Madhab.Hanafi : Madhab.Shafi;
  return params;
}

export function getOfflineHijriDate(date: Date): { day: number; month: number; year: number } {
  try {
    const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    });
    const parts = fmt.formatToParts(date);
    const day = parseInt(parts.find((p) => p.type === 'day')?.value ?? '1', 10);
    const month = parseInt(parts.find((p) => p.type === 'month')?.value ?? '1', 10);
    const yearRaw = parts.find((p) => p.type === 'year')?.value ?? '1448';
    const year = parseInt(yearRaw.replace(/\D/g, ''), 10) || 1448;
    if (day >= 1 && day <= 30 && month >= 1 && month <= 12) {
      return { day, month, year };
    }
  } catch {
    // Fallback Kuwaiti algorithm approximation
  }
  // Julian day based simple Islamic approximation
  const jd = Math.floor(date.getTime() / 86400000 + 2440587.5);
  let l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const month = Math.floor((24 * l) / 709);
  const day = l - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;
  return {
    day: Math.max(1, Math.min(30, day)),
    month: Math.max(1, Math.min(12, month)),
    year,
  };
}

export function computeOfflineMonth(
  latitude: number,
  longitude: number,
  year: number,
  month: number,
  method: number,
  school: 1 | 0
): DayPrayerTimes[] {
  const coords = new Coordinates(latitude, longitude);
  const params = getAdhanParams(method, school);
  const daysInMonth = new Date(year, month, 0).getDate();
  const result: DayPrayerTimes[] = [];

  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(year, month - 1, d, 12, 0, 0);
    const pt = new PrayerTimes(coords, date, params);
    const hijri = getOfflineHijriDate(date);
    result.push({
      dateKey: `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      gregorianDay: d,
      gregorianMonth: month,
      gregorianYear: year,
      weekdayIndex: date.getDay(),
      hijriDay: hijri.day,
      hijriMonthNumber: hijri.month,
      hijriYear: hijri.year,
      timings: {
        Fajr: formatTimeHHMM(pt.fajr),
        Sunrise: formatTimeHHMM(pt.sunrise),
        Dhuhr: formatTimeHHMM(pt.dhuhr),
        Asr: formatTimeHHMM(pt.asr),
        Maghrib: formatTimeHHMM(pt.maghrib),
        Isha: formatTimeHHMM(pt.isha),
      },
      source: 'offline',
    });
  }

  return result;
}

interface AladhanDayItem {
  timings: Record<string, string>;
  date: {
    gregorian: {
      day: string;
      month: { number: number };
      year: string;
    };
    hijri: {
      day: string;
      month: { number: number; en: string };
      year: string;
    };
  };
}

function buildCacheKey(city: City, year: number, month: number, method: number, school: 1 | 0): string {
  const lat = city.latitude.toFixed(2);
  const lon = city.longitude.toFixed(2);
  return `${STORAGE_KEYS.CALENDAR_PREFIX}${lat}_${lon}_${year}_${month}_${method}_${school}_v2`;
}

export interface MonthlyScheduleResult {
  days: DayPrayerTimes[];
  fromCache: boolean;
  isOffline: boolean;
}

const monthMemoryCache = new Map<string, DayPrayerTimes[]>();

export async function fetchMonthlySchedule(
  city: City,
  year: number,
  month: number,
  method: number,
  school: 1 | 0,
  forceRefresh = false
): Promise<MonthlyScheduleResult> {
  const cacheKey = buildCacheKey(city, year, month, method, school);
  if (!forceRefresh) {
    const memHit = monthMemoryCache.get(cacheKey);
    if (memHit && memHit.length >= 28) {
      return {
        days: memHit,
        fromCache: true,
        isOffline: memHit[0]?.source === 'offline',
      };
    }
  }

  const cached = await readJSON<DayPrayerTimes[] | null>(cacheKey, null);

  if (cached && cached.length >= 28 && !forceRefresh) {
    monthMemoryCache.set(cacheKey, cached);
    return {
      days: cached,
      fromCache: true,
      isOffline: cached[0]?.source === 'offline',
    };
  }

  // Primary zero-error official calendar for Uzbekistan cities (Islom.uz / O'MI Hanafi)
  if (method === 99 && school === 1) {
    const uzSlug = resolveUzbekistanSlug(city);
    if (uzSlug) {
      const officialDays = await fetchNamozvaqtiMonth(uzSlug, year, month);
      if (officialDays && officialDays.length >= 28) {
        monthMemoryCache.set(cacheKey, officialDays);
        await writeJSON(cacheKey, officialDays);
        return { days: officialDays, fromCache: false, isOffline: false };
      }
    }
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8500);

  try {
    if (!isValidCoordinates(city.latitude, city.longitude)) {
      throw new Error('Invalid coordinates');
    }
    const url =
      method === 99
        ? `https://api.aladhan.com/v1/calendar/${year}/${month}?latitude=${city.latitude}&longitude=${city.longitude}&method=99&methodSettings=15.5,null,15.0&tune=0,0,0,5,0,1,0,0,0&school=${school}`
        : `https://api.aladhan.com/v1/calendar/${year}/${month}?latitude=${city.latitude}&longitude=${city.longitude}&method=${method}&school=${school}`;
    if (!isSafeHttpsUrl(url, ['api.aladhan.com'])) {
      throw new Error('Unsafe URL blocked');
    }
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const json = (await res.json()) as { code?: number; data?: AladhanDayItem[] };
    if (!json.data || !Array.isArray(json.data) || json.data.length === 0) {
      throw new Error('Empty API response');
    }

    const days: DayPrayerTimes[] = json.data.map((item) => {
      const gDay = parseInt(item.date.gregorian.day, 10);
      const gMonth = item.date.gregorian.month.number;
      const gYear = parseInt(item.date.gregorian.year, 10);
      const dateObj = new Date(gYear, gMonth - 1, gDay);

      return {
        dateKey: `${gYear}-${String(gMonth).padStart(2, '0')}-${String(gDay).padStart(2, '0')}`,
        gregorianDay: gDay,
        gregorianMonth: gMonth,
        gregorianYear: gYear,
        weekdayIndex: dateObj.getDay(),
        hijriDay: parseInt(item.date.hijri.day, 10) || 1,
        hijriMonthNumber: item.date.hijri.month.number || 1,
        hijriYear: parseInt(item.date.hijri.year, 10) || 1448,
        hijriMonthName: item.date.hijri.month.en,
        timings: {
          Fajr: sanitizeTime(item.timings.Fajr),
          Sunrise: sanitizeTime(item.timings.Sunrise),
          Dhuhr: sanitizeTime(item.timings.Dhuhr),
          Asr: sanitizeTime(item.timings.Asr),
          Maghrib: sanitizeTime(item.timings.Maghrib),
          Isha: sanitizeTime(item.timings.Isha),
        },
        source: 'aladhan',
      };
    });

    monthMemoryCache.set(cacheKey, days);
    await writeJSON(cacheKey, days);
    return { days, fromCache: false, isOffline: false };
  } catch {
    if (cached && cached.length >= 28) {
      return { days: cached, fromCache: true, isOffline: true };
    }
    const offlineDays = computeOfflineMonth(city.latitude, city.longitude, year, month, method, school);
    return { days: offlineDays, fromCache: false, isOffline: true };
  } finally {
    clearTimeout(timeout);
  }
}

export function getNextPrayerInfo(
  today: DayPrayerTimes | null,
  tomorrow: DayPrayerTimes | null,
  now: Date = new Date()
): NextPrayerInfo | null {
  if (!today) return null;

  const currentTotalSec =
    now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

  const todayEvents = PRAYER_ORDER.map((key) => ({
    key,
    time: today.timings[key],
    sec: parseTimeToMinutes(today.timings[key]) * 60,
  }));

  // Find first prayer strictly ahead of current time
  for (let i = 0; i < todayEvents.length; i++) {
    const ev = todayEvents[i];
    if (ev.sec > currentTotalSec) {
      const prevSec = i > 0 ? todayEvents[i - 1].sec : 0;
      const prevKey: PrayerKey = i > 0 ? todayEvents[i - 1].key : 'Isha';
      const remainingSeconds = ev.sec - currentTotalSec;
      const span = i > 0 ? Math.max(1, ev.sec - prevSec) : Math.max(1, ev.sec);
      const elapsed = i > 0 ? currentTotalSec - prevSec : currentTotalSec;
      return {
        currentKey: prevKey,
        nextKey: ev.key,
        nextName: PRAYER_NAMES_UZ[ev.key],
        nextTime: ev.time,
        isTomorrow: false,
        remainingSeconds,
        remainingFormatted: formatCountdown(remainingSeconds),
        progress: Math.max(0, Math.min(1, elapsed / span)),
      };
    }
  }

  // After Xufton (Isha) -> roll over to tomorrow's Bomdod (Fajr)
  const tomorrowFajrTime = tomorrow?.timings.Fajr ?? today.timings.Fajr;
  const tomorrowDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const targetDate = parseTimeToDate(tomorrowDate, tomorrowFajrTime);
  const ishaDate = parseTimeToDate(now, today.timings.Isha);
  const remainingSeconds = Math.max(0, Math.floor((targetDate.getTime() - now.getTime()) / 1000));
  const totalSpan = Math.max(1, Math.floor((targetDate.getTime() - ishaDate.getTime()) / 1000));
  const elapsed = Math.max(0, totalSpan - remainingSeconds);

  return {
    currentKey: 'Isha',
    nextKey: 'Fajr',
    nextName: PRAYER_NAMES_UZ.Fajr,
    nextTime: tomorrowFajrTime,
    isTomorrow: true,
    remainingSeconds,
    remainingFormatted: formatCountdown(remainingSeconds),
    progress: Math.max(0, Math.min(1, elapsed / totalSpan)),
  };
}

export function isPrayerPassed(
  prayerKey: PrayerKey,
  today: DayPrayerTimes | null,
  now: Date = new Date()
): boolean {
  if (!today) return false;
  const nowMin = now.getHours() * 60 + now.getMinutes();
  return parseTimeToMinutes(today.timings[prayerKey]) <= nowMin;
}
