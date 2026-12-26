import { cyrillicToLatinUz } from '../utils/uzbekScript';
import { isSafeHttpsUrl } from './security';
import { readJSON, STORAGE_KEYS, writeJSON } from './storage';

export interface QuranAyah {
  number: number; // global ayah number 1..6236
  numberInSurah: number;
  arabic: string;
  uzCyrillic: string;
  uzLatin: string;
  audioUrl: string;
}

export interface QuranSurahDetail {
  surahNumber: number;
  ayahs: QuranAyah[];
  fromCache: boolean;
}

interface AlQuranAyah {
  number: number;
  numberInSurah: number;
  text?: string;
  audio?: string;
}

interface AlQuranEdition {
  identifier: string;
  ayahs: AlQuranAyah[];
}

const memoryCache = new Map<number, QuranAyah[]>();

export async function fetchSurahDetail(surahNumber: number): Promise<QuranSurahDetail> {
  if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
    throw new Error("Noto'g'ri sura raqami");
  }

  const memHit = memoryCache.get(surahNumber);
  if (memHit && memHit.length > 0) {
    return { surahNumber, ayahs: memHit, fromCache: true };
  }

  const cacheKey = `${STORAGE_KEYS.QURAN_SURAH_PREFIX}${surahNumber}`;
  const cached = await readJSON<QuranAyah[] | null>(cacheKey, null);
  if (Array.isArray(cached) && cached.length > 0) {
    memoryCache.set(surahNumber, cached);
    return { surahNumber, ayahs: cached, fromCache: true };
  }

  const url = `https://api.alquran.cloud/v1/surah/${surahNumber}/editions/quran-uthmani,uz.sodik,ar.alafasy`;
  if (!isSafeHttpsUrl(url, ['api.alquran.cloud'])) {
    throw new Error('Xavfsiz bo‘lmagan manzil');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const json = (await res.json()) as { data?: AlQuranEdition[] };
    const editions = json.data ?? [];
    const arEd = editions.find((e) => e.identifier === 'quran-uthmani') ?? editions[0];
    const uzEd = editions.find((e) => e.identifier === 'uz.sodik') ?? editions[1];
    const auEd = editions.find((e) => e.identifier === 'ar.alafasy') ?? editions[2];

    if (!arEd || !Array.isArray(arEd.ayahs) || arEd.ayahs.length === 0) {
      throw new Error('Sura ma‘lumotlari bo‘sh');
    }

    const ayahs: QuranAyah[] = arEd.ayahs.map((arItem, idx) => {
      const cleanAr = (arItem.text ?? '').replace(/^\uFEFF/, '').trim();
      const rawUz = (uzEd?.ayahs?.[idx]?.text ?? '').trim();
      const rawAudio = auEd?.ayahs?.[idx]?.audio ?? '';
      const safeAudio =
        rawAudio && isSafeHttpsUrl(rawAudio, ['cdn.islamic.network'])
          ? rawAudio
          : `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${arItem.number}.mp3`;

      return {
        number: arItem.number,
        numberInSurah: arItem.numberInSurah,
        arabic: cleanAr,
        uzCyrillic: rawUz,
        uzLatin: cyrillicToLatinUz(rawUz),
        audioUrl: safeAudio,
      };
    });

    memoryCache.set(surahNumber, ayahs);
    await writeJSON(cacheKey, ayahs);
    return { surahNumber, ayahs, fromCache: false };
  } finally {
    clearTimeout(timer);
  }
}
