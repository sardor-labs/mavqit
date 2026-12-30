import AsyncStorage from '@react-native-async-storage/async-storage';

export const STORAGE_KEYS = {
  CITY: '@namoz/selected_city_v1',
  SETTINGS: '@namoz/settings_v1',
  THEME: '@namoz/theme_mode_v1',
  CALENDAR_PREFIX: '@namoz/cal_v1_',
  TASBIH_STATE: '@namoz/tasbih_state_v1',
  DUA_FAVORITES: '@namoz/dua_favorites_v1',
  PRAYED_PREFIX: '@namoz/prayed_v1_',
  DUA_FONT_SCALE: '@namoz/dua_font_scale_v1',
  DUA_PROGRESS_PREFIX: '@namoz/dua_progress_v1_',
  QURAN_SURAH_PREFIX: '@namoz/quran_surah_v1_',
  QURAN_LAST_READ: '@namoz/quran_last_read_v1',
  QURAN_BOOKMARKS: '@namoz/quran_bookmarks_v1',
  QURAN_PREFS: '@namoz/quran_prefs_v1',
  QURAN_KHATM: '@namoz/quran_khatm_v1',
  QURAN_HIFZ: '@namoz/quran_hifz_v1',
  MUALLIM_PROGRESS: '@namoz/muallim_progress_v1',
  QAZO_COUNTS: '@namoz/qazo_counts_v1',
  PERMISSIONS_ONBOARDED: '@namoz/permissions_onboarded_v1',
};

export async function readJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function writeJSON<T>(key: string, value: T): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota/serialization errors gracefully
  }
}

export async function removeKey(key: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(key);
  } catch {
    // Ignore
  }
}
