import {
  CalculationMethodOption,
  DayPrayerTimes,
  IslamicEvent,
  NotifiablePrayerKey,
  PrayerKey,
} from '../types';

export interface FastingDayInfo {
  isFastingDay: true;
  isRamadan: boolean;
  label: string;
  reason: string;
}

/**
 * Determines whether a given day is Ramadan or a recommended Sunnah fasting day.
 * Returns null on forbidden fasting days (Eid al-Fitr, Eid al-Adha, Tashriq days 11-13)
 * and on ordinary non-fasting days.
 */
export function getFastingDayInfo(day: DayPrayerTimes | null): FastingDayInfo | null {
  if (!day) return null;

  const { hijriMonthNumber: hm, hijriDay: hd, weekdayIndex: wd } = day;

  // Forbidden fasting days MUST override Mon/Thu/13th
  if (hm === 10 && hd === 1) return null; // Ramazon hayiti (Iyd al-Fitr)
  if (hm === 12 && hd >= 10 && hd <= 13) return null; // Qurbon hayiti va Tashriq kunlari

  if (hm === 9) {
    return {
      isFastingDay: true,
      isRamadan: true,
      label: `Ramazon · ${hd}-kun`,
      reason: 'Muborak Ramazon ro‘zasi',
    };
  }
  if (hm === 12 && hd === 9) {
    return {
      isFastingDay: true,
      isRamadan: false,
      label: 'Arafa kuni',
      reason: 'Arafa kuni sunnat ro‘zasi',
    };
  }
  if (hm === 1 && (hd === 9 || hd === 10 || hd === 11)) {
    return {
      isFastingDay: true,
      isRamadan: false,
      label: hd === 10 ? 'Ashuro kuni' : 'Ashuro · Muharram',
      reason: 'Muharram oyidagi sunnat ro‘za',
    };
  }
  if (hm === 12 && hd >= 1 && hd <= 8) {
    return {
      isFastingDay: true,
      isRamadan: false,
      label: `Zulhijja · ${hd}-kun`,
      reason: 'Zulhijjaning fazilatli kunlari',
    };
  }
  if (hd === 13 || hd === 14 || hd === 15) {
    return {
      isFastingDay: true,
      isRamadan: false,
      label: 'Ayyomul Biyz',
      reason: 'Hijriy oyning oq kunlari (13–15)',
    };
  }
  if (hm === 10 && hd >= 2) {
    return {
      isFastingDay: true,
      isRamadan: false,
      label: 'Shavvol ro‘zasi',
      reason: 'Shavvol oyining 6 kunlik sunnat ro‘zasi',
    };
  }
  if (wd === 1) {
    return {
      isFastingDay: true,
      isRamadan: false,
      label: 'Dushanba ro‘zasi',
      reason: 'Haftalik sunnat ro‘za kuni',
    };
  }
  if (wd === 4) {
    return {
      isFastingDay: true,
      isRamadan: false,
      label: 'Payshanba ro‘zasi',
      reason: 'Haftalik sunnat ro‘za kuni',
    };
  }

  return null;
}

export const PRAYER_ORDER: PrayerKey[] = [
  'Fajr',
  'Sunrise',
  'Dhuhr',
  'Asr',
  'Maghrib',
  'Isha',
];

export const NOTIFIABLE_PRAYERS: NotifiablePrayerKey[] = [
  'Fajr',
  'Dhuhr',
  'Asr',
  'Maghrib',
  'Isha',
];

export const PRAYER_NAMES_UZ: Record<PrayerKey, string> = {
  Fajr: 'Bomdod',
  Sunrise: 'Quyosh',
  Dhuhr: 'Peshin',
  Asr: 'Asr',
  Maghrib: 'Shom',
  Isha: 'Xufton',
};

export const PRAYER_SUBTITLES_UZ: Record<PrayerKey, string> = {
  Fajr: 'Saharlik tugashi · Tong',
  Sunrise: 'Quyosh chiqish vaqti',
  Dhuhr: 'Zavol · Tush payti',
  Asr: 'Ikkinchi yarmi · Hanafiy',
  Maghrib: 'Iftor · Quyosh botishi',
  Isha: 'Tungi namoz',
};

export const GREGORIAN_MONTHS_UZ: string[] = [
  'Yanvar',
  'Fevral',
  'Mart',
  'Aprel',
  'May',
  'Iyun',
  'Iyul',
  'Avgust',
  'Sentabr',
  'Oktabr',
  'Noyabr',
  'Dekabr',
];

export const HIJRI_MONTHS_UZ: string[] = [
  'Muharram',
  'Safar',
  "Rabiul avval",
  'Rabiul soniy',
  'Jumodul avval',
  'Jumodul soniy',
  'Rajab',
  "Sha'bon",
  'Ramazon',
  'Shavvol',
  "Zulqa'da",
  'Zulhijja',
];

export const WEEKDAYS_UZ: string[] = [
  'Yakshanba',
  'Dushanba',
  'Seshanba',
  'Chorshanba',
  'Payshanba',
  'Juma',
  'Shanba',
];

export const WEEKDAYS_SHORT_UZ: string[] = [
  'Yak',
  'Dush',
  'Sesh',
  'Chor',
  'Pay',
  'Jum',
  'Shan',
];

export const CALCULATION_METHODS: CalculationMethodOption[] = [
  {
    id: 99,
    name: 'Islom.uz / O‘zbekiston (Rasmiy)',
    shortName: 'Islom.uz (O‘MI)',
    description: 'O‘zbekiston Musulmonlari Idorasi rasmiy taqvimi (aniq daqiqalik)',
  },
  {
    id: 3,
    name: 'Butun Dunyo Islom Uyushmasi (MWL)',
    shortName: 'MWL (Islom Uyushmasi)',
    description: "Dunyoning ko'plab mamlakatlari uchun asosiy standart (Bomdod 18°, Xufton 17°)",
  },
  {
    id: 4,
    name: 'Umm al-Qura (Makka)',
    shortName: 'Umm al-Qura',
    description: 'Saudiya Arabistoni va Fors ko‘rfazi davlatlari uchun (Bomdod 18.5°, Xufton +90 daq)',
  },
  {
    id: 13,
    name: 'Diyanet (Turkiya)',
    shortName: 'Diyanet',
    description: "Turkiya va Yevropadagi ko'plab jamoalar usuli",
  },
  {
    id: 5,
    name: 'Misr Bosh Geodeziya Boshqarmasi',
    shortName: 'Misr',
    description: 'Afrika, Yaqin Sharq va Osiyo ayrim hududlari uchun',
  },
  {
    id: 2,
    name: 'ISNA (Shimoliy Amerika)',
    shortName: 'ISNA',
    description: 'AQSH va Kanada musulmonlari uchun (15° / 15°)',
  },
  {
    id: 14,
    name: 'Rossiya / MDH Musulmonlar Idorasi',
    shortName: 'MDH / Rossiya',
    description: 'Shimoliy kengliklar va MDH hududlari uchun (Bomdod 16°, Xufton 15°)',
  },
];

export const ISLAMIC_EVENTS: IslamicEvent[] = [
  {
    id: 'hijri-new-year',
    hijriMonth: 1,
    hijriDay: 1,
    title: 'Hijriy Yangi Yil',
    description: "Muharram oyining birinchi kuni — musulmon taqvimining boshlanishi.",
    isMajor: true,
  },
  {
    id: 'ashura',
    hijriMonth: 1,
    hijriDay: 10,
    title: 'Ashuro kuni',
    description: "Muharramning 10-kuni. Bu kunda ro'za tutish sunnatdir (9-10 yoki 10-11 kunlari).",
  },
  {
    id: 'mawlid',
    hijriMonth: 3,
    hijriDay: 12,
    title: 'Mavlidun Nabiy',
    description: "Payg'ambarimiz Muhammad sollallohu alayhi vasallam tavallud topgan oy va kun.",
    isMajor: true,
  },
  {
    id: 'isra-miraj',
    hijriMonth: 7,
    hijriDay: 27,
    title: "Isro va Me'roj kechasi",
    description: "Payg'ambarimizning Makkadan Quddusga, so'ngra osmonlarga ko'tarilib, besh vaqt namoz farz qilingan kecha.",
  },
  {
    id: 'baraa',
    hijriMonth: 8,
    hijriDay: 15,
    title: 'Baroat kechasi',
    description: "Sha'bon oyining 15-kechasi — duo, istig'for va ibodat kechasi.",
  },
  {
    id: 'ramadan-start',
    hijriMonth: 9,
    hijriDay: 1,
    title: 'Ramazon oyining boshlanishi',
    description: "Muborak Ramazon oyi — farz ro'za, Qur'on tilovati va taroveh namozlari oyi.",
    isMajor: true,
  },
  {
    id: 'laylat-qadr',
    hijriMonth: 9,
    hijriDay: 27,
    title: 'Qadr kechasi (taxminiy)',
    description: "Ming oydan yaxshiroq kecha. Ramazonning oxirgi o'n toq kechalarida izlanadi.",
    isMajor: true,
  },
  {
    id: 'eid-fitr',
    hijriMonth: 10,
    hijriDay: 1,
    title: 'Ramazon hayiti (Iyd al-Fitr)',
    description: "Shavvol oyining 1-kuni — Ramazon ro'zasini tugatish bayrami.",
    isMajor: true,
  },
  {
    id: 'arafah',
    hijriMonth: 12,
    hijriDay: 9,
    title: 'Arafa kuni',
    description: "Hajning eng ulug' rukni bajariladigan kun. Hojilardan tashqarilar uchun ro'za tutish sunnat.",
    isMajor: true,
  },
  {
    id: 'eid-adha',
    hijriMonth: 12,
    hijriDay: 10,
    title: 'Qurbon hayiti (Iyd al-Adho)',
    description: "Zulhijja oyining 10-kuni — qurbonlik va xayr-ehson bayrami.",
    isMajor: true,
  },
];

export function formatHijriDateUz(day: number, monthNumber: number, year: number): string {
  const monthName = HIJRI_MONTHS_UZ[(monthNumber - 1) % 12] || HIJRI_MONTHS_UZ[0];
  return `${day} ${monthName}, ${year}`;
}

export function formatGregorianDateUz(day: number, month: number, year: number, weekdayIndex?: number): string {
  const monthName = GREGORIAN_MONTHS_UZ[(month - 1) % 12] || GREGORIAN_MONTHS_UZ[0];
  if (weekdayIndex !== undefined && WEEKDAYS_UZ[weekdayIndex]) {
    return `${WEEKDAYS_UZ[weekdayIndex]}, ${day}-${monthName} ${year}`;
  }
  return `${day}-${monthName} ${year}`;
}
