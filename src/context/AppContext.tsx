import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { consumeNativeCheckins } from '../../modules/mavqit-alarm';
import { setLivePrayerBarEnabled, syncPrayerWidget } from '../../modules/mavqit-widget';
import { DEFAULT_CITY } from '../data/cities';
import {
  configureNotifications,
  getScheduledAlarmSummary,
  requestNotificationPermission,
  schedulePrayerNotifications,
  setupAlarmResponseListener,
} from '../services/notifications';
import { fetchMonthlySchedule, formatDateKey } from '../services/prayerApi';
import { applyNativeCheckins } from '../services/prayerTracker';
import { sanitizeCity, sanitizeSettings } from '../services/security';
import { readJSON, STORAGE_KEYS, writeJSON } from '../services/storage';
import {
  AppSettings,
  City,
  DayPrayerTimes,
  NotifiablePrayerKey,
} from '../types';

export const DEFAULT_SETTINGS: AppSettings = {
  themeMode: 'light',
  school: 1, // Hanafiy default (Uzbekistan / Central Asia)
  method: 99, // Islom.uz / O'zbekiston Musulmonlari Idorasi (official zero-error taqvim)
  notificationsEnabled: false,
  prayerNotifications: {
    Fajr: true,
    Dhuhr: true,
    Asr: true,
    Maghrib: true,
    Isha: true,
  },
  prayerAlertModes: {
    Fajr: 'adhan',
    Dhuhr: 'adhan',
    Asr: 'adhan',
    Maghrib: 'adhan',
    Isha: 'adhan',
  },
  preReminderMinutes: 10,
  tahajjudReminderEnabled: false,
  tahajjudReminderOffset: 0,
  tahajjudCustomTime: null,
  tahajjudSound: 'alarm',
  jumaReminderEnabled: false,
  fastingReminderEnabled: false,
  postPrayerCheckEnabled: true,
  livePrayerBarEnabled: true,
  islomUzDefaultApplied: true,
  adhanSound: 'modern',
  tasbihSound: true,
  tasbihHaptic: true,
};

export type SettingsModalView = 'main' | 'notifications';

interface AppContextValue {
  city: City;
  setCity: (nextCity: City) => void;
  settings: AppSettings;
  updateSettings: (partial: Partial<AppSettings>) => void;
  togglePrayerNotification: (prayerKey: NotifiablePrayerKey) => Promise<void>;
  toggleTahajjudReminder: () => Promise<void>;
  enableNotifications: (enabled: boolean) => Promise<boolean>;
  monthSchedule: DayPrayerTimes[];
  todayKey: string;
  todayTimes: DayPrayerTimes | null;
  tomorrowTimes: DayPrayerTimes | null;
  isLoading: boolean;
  isOffline: boolean;
  error: string | null;
  refreshSchedule: (force?: boolean) => Promise<void>;
  scheduledCount: number;
  nextAlarmSummary: string | null;
  cityPickerVisible: boolean;
  setCityPickerVisible: (v: boolean) => void;
  settingsModalVisible: boolean;
  setSettingsModalVisible: (v: boolean) => void;
  settingsInitialView: SettingsModalView;
  openSettings: (view?: SettingsModalView) => void;
  checkinSyncVersion: number;
  notifyTrackerChanged: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [hydrated, setHydrated] = useState(false);
  const [city, setCityState] = useState<City>(DEFAULT_CITY);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [monthSchedule, setMonthSchedule] = useState<DayPrayerTimes[]>([]);
  const [nextMonthDays, setNextMonthDays] = useState<DayPrayerTimes[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scheduledCount, setScheduledCount] = useState(0);
  const [nextAlarmSummary, setNextAlarmSummary] = useState<string | null>(null);
  const [appActiveTick, setAppActiveTick] = useState(0);
  const scheduledCountRef = useRef(0);
  const lastResumeSyncRef = useRef(0);

  useEffect(() => {
    scheduledCountRef.current = scheduledCount;
  }, [scheduledCount]);
  const [cityPickerVisible, setCityPickerVisible] = useState(false);
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);
  const [settingsInitialView, setSettingsInitialView] = useState<SettingsModalView>('main');
  const [todayKey, setTodayKey] = useState(() => formatDateKey(new Date()));
  const [checkinSyncVersion, setCheckinSyncVersion] = useState(0);

  const notifyTrackerChanged = useCallback(() => {
    setCheckinSyncVersion((v) => v + 1);
  }, []);

  const openSettings = useCallback((view: SettingsModalView = 'main') => {
    setSettingsInitialView(view);
    setSettingsModalVisible(true);
  }, []);

  // Track midnight & month rollover even when app stays open across days
  useEffect(() => {
    const syncDateKey = () => {
      const nextKey = formatDateKey(new Date());
      setTodayKey((prev) => (prev === nextKey ? prev : nextKey));
    };
    const intervalId = setInterval(syncDateKey, 60 * 1000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncDateKey();
    });
    return () => {
      clearInterval(intervalId);
      sub.remove();
    };
  }, []);

  // Hydrate persisted city & settings with strict validation
  useEffect(() => {
    configureNotifications();
    let mounted = true;
    Promise.all([
      readJSON<unknown>(STORAGE_KEYS.CITY, null),
      readJSON<unknown>(STORAGE_KEYS.SETTINGS, null),
    ]).then(([savedCity, savedSettings]) => {
      if (!mounted) return;
      const validCity = sanitizeCity(savedCity);
      if (validCity) {
        setCityState(validCity);
      }
      const hydratedSettings = sanitizeSettings(savedSettings, DEFAULT_SETTINGS);
      // One-time upgrade: migrate existing users from old default MWL (3) to official Islom.uz (99)
      if (savedSettings && !hydratedSettings.islomUzDefaultApplied) {
        if (hydratedSettings.method === 3) {
          hydratedSettings.method = 99;
        }
        hydratedSettings.islomUzDefaultApplied = true;
        void writeJSON(STORAGE_KEYS.SETTINGS, hydratedSettings);
      }
      setSettings(hydratedSettings);
      setHydrated(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const loadCurrentMonth = useCallback(
    async (targetCity: City, targetSettings: AppSettings, force = false) => {
      setIsLoading(true);
      setError(null);
      try {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1;

        const res = await fetchMonthlySchedule(
          targetCity,
          year,
          month,
          targetSettings.method,
          targetSettings.school,
          force
        );

        setMonthSchedule(res.days);
        setIsOffline(res.isOffline);

        // Preload next month's first 5 days near month-end (for Isha->Fajr rollover & 5-day alarm window)
        const daysInMonth = new Date(year, month, 0).getDate();
        if (now.getDate() >= daysInMonth - 5) {
          const nextDate = new Date(year, month, 1);
          const nextRes = await fetchMonthlySchedule(
            targetCity,
            nextDate.getFullYear(),
            nextDate.getMonth() + 1,
            targetSettings.method,
            targetSettings.school,
            false
          );
          setNextMonthDays(nextRes.days.slice(0, 5));
        } else {
          setNextMonthDays([]);
        }
      } catch {
        setError("Namoz vaqtlarini yuklashda xatolik yuz berdi.");
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const activeYearMonth = todayKey.slice(0, 7);

  // Fetch schedule when hydrated, month rolls over, or city/method/school changes
  useEffect(() => {
    if (!hydrated) return;
    void loadCurrentMonth(city, settings, false);
  }, [hydrated, city, activeYearMonth, settings.method, settings.school, loadCurrentMonth]);

  // Consume native notification check-in taps ("Ha, o'qidim" / "Yo'q")
  useEffect(() => {
    if (!hydrated) return;
    let active = true;
    const syncCheckins = async () => {
      try {
        const pending = await consumeNativeCheckins();
        if (!active || pending.length === 0) return;
        const changed = await applyNativeCheckins(pending);
        if (active && changed) {
          setCheckinSyncVersion((v) => v + 1);
        }
      } catch {
        // Ignore check-in sync error gracefully
      }
    };
    void syncCheckins();
    const removeNotifListener = setupAlarmResponseListener(() => {
      if (active) {
        setCheckinSyncVersion((v) => v + 1);
      }
    });
    const intervalId = setInterval(() => {
      if (AppState.currentState === 'active') {
        void syncCheckins();
      }
    }, 5000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void syncCheckins();
        if (scheduledCountRef.current === 0 || Date.now() - lastResumeSyncRef.current > 60_000) {
          lastResumeSyncRef.current = Date.now();
          setAppActiveTick((t) => t + 1);
        }
      }
    });
    return () => {
      active = false;
      removeNotifListener();
      clearInterval(intervalId);
      sub.remove();
    };
  }, [hydrated]);

  // Reschedule local notifications when schedule, day, or notification settings change
  useEffect(() => {
    if (!hydrated || monthSchedule.length === 0) return;
    let active = true;
    const pool = nextMonthDays.length > 0 ? [...monthSchedule, ...nextMonthDays] : monthSchedule;
    void schedulePrayerNotifications(pool, settings, city.uzName).then(async (count) => {
      if (!active) return;
      const summary = await getScheduledAlarmSummary();
      if (!active) return;
      setScheduledCount(summary.total > 0 ? summary.total : count);
      setNextAlarmSummary(settings.notificationsEnabled ? summary.nextSummary : null);
    });
    return () => {
      active = false;
    };
  }, [
    hydrated,
    todayKey,
    monthSchedule,
    nextMonthDays,
    city.uzName,
    settings.notificationsEnabled,
    settings.prayerNotifications,
    settings.prayerAlertModes,
    settings.preReminderMinutes,
    settings.tahajjudReminderEnabled,
    settings.tahajjudReminderOffset,
    settings.tahajjudCustomTime,
    settings.tahajjudSound,
    settings.jumaReminderEnabled,
    settings.fastingReminderEnabled,
    settings.postPrayerCheckEnabled,
    appActiveTick,
  ]);

  // Sync 35-day offline schedule to the native Android 4x2 home screen widget
  useEffect(() => {
    if (!hydrated || monthSchedule.length === 0) return;
    const pool = nextMonthDays.length > 0 ? [...monthSchedule, ...nextMonthDays] : monthSchedule;
    const upcoming = pool.filter((d) => d.dateKey >= todayKey).slice(0, 35);
    if (upcoming.length === 0) return;
    const shortGreg = [
      'Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyn',
      'Iyl', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek',
    ];
    const shortHijri = [
      'Muharram', 'Safar', 'R.avval', 'R.soniy', 'J.avval', 'J.soniy',
      'Rajab', 'Sha’bon', 'Ramazon', 'Shavvol', 'Zulqa’da', 'Zulhijja',
    ];
    void syncPrayerWidget({
      cityName: city.uzName,
      days: upcoming.map((d) => {
        const gregPart = `${d.gregorianDay} ${shortGreg[d.gregorianMonth - 1] ?? ''}`.trim();
        const hijriPart = `${d.hijriDay} ${shortHijri[d.hijriMonthNumber - 1] ?? d.hijriMonthName ?? ''}`.trim();
        return {
          dateKey: d.dateKey,
          hijriShort: `${gregPart} · ${hijriPart}`,
          Fajr: d.timings.Fajr,
          Sunrise: d.timings.Sunrise,
          Dhuhr: d.timings.Dhuhr,
          Asr: d.timings.Asr,
          Maghrib: d.timings.Maghrib,
          Isha: d.timings.Isha,
        };
      }),
    });
  }, [hydrated, city.uzName, monthSchedule, nextMonthDays, todayKey]);

  // Sync ongoing sticky live prayer notification bar (Android only, non-prompting)
  useEffect(() => {
    if (!hydrated || Platform.OS !== 'android') return;
    if (!settings.livePrayerBarEnabled) {
      void setLivePrayerBarEnabled(false);
      return;
    }
    let active = true;
    void Notifications.getPermissionsAsync()
      .then((perms) => {
        if (!active) return;
        void setLivePrayerBarEnabled(perms.granted);
      })
      .catch(() => {
        // Ignore permission check failure gracefully
      });
    return () => {
      active = false;
    };
  }, [hydrated, settings.livePrayerBarEnabled, settings.notificationsEnabled, monthSchedule.length, appActiveTick]);

  const setCity = useCallback((nextCity: City) => {
    setCityState(nextCity);
    void writeJSON(STORAGE_KEYS.CITY, nextCity);
  }, []);

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next: AppSettings = {
        ...prev,
        ...partial,
        prayerNotifications: {
          ...prev.prayerNotifications,
          ...(partial.prayerNotifications ?? {}),
        },
        prayerAlertModes: {
          ...prev.prayerAlertModes,
          ...(partial.prayerAlertModes ?? {}),
        },
      };
      void writeJSON(STORAGE_KEYS.SETTINGS, next);
      return next;
    });
  }, []);

  const enableNotifications = useCallback(
    async (enabled: boolean): Promise<boolean> => {
      if (enabled) {
        const granted = await requestNotificationPermission();
        if (!granted) {
          return false;
        }
      }
      updateSettings({ notificationsEnabled: enabled });
      return true;
    },
    [updateSettings]
  );

  const togglePrayerNotification = useCallback(
    async (prayerKey: NotifiablePrayerKey) => {
      if (!settings.notificationsEnabled) {
        const granted = await requestNotificationPermission();
        if (!granted) return;
        updateSettings({
          notificationsEnabled: true,
          prayerNotifications: {
            ...settings.prayerNotifications,
            [prayerKey]: true,
          },
        });
        return;
      }
      updateSettings({
        prayerNotifications: {
          ...settings.prayerNotifications,
          [prayerKey]: !settings.prayerNotifications[prayerKey],
        },
      });
    },
    [settings.notificationsEnabled, settings.prayerNotifications, updateSettings]
  );

  const toggleTahajjudReminder = useCallback(async () => {
    if (!settings.tahajjudReminderEnabled) {
      if (!settings.notificationsEnabled) {
        const granted = await requestNotificationPermission();
        if (!granted) return;
      }
      updateSettings({
        notificationsEnabled: true,
        tahajjudReminderEnabled: true,
      });
      return;
    }
    updateSettings({ tahajjudReminderEnabled: false });
  }, [settings.tahajjudReminderEnabled, settings.notificationsEnabled, updateSettings]);

  const refreshSchedule = useCallback(
    async (force = true) => {
      await loadCurrentMonth(city, settings, force);
    },
    [city, settings, loadCurrentMonth]
  );

  const { todayTimes, tomorrowTimes } = useMemo(() => {
    const [y, m, d] = todayKey.split('-').map((n) => parseInt(n, 10));
    const tomorrowDate = new Date(y, m - 1, d + 1);
    const tomorrowKey = formatDateKey(tomorrowDate);

    const today = monthSchedule.find((item) => item.dateKey === todayKey) ?? null;
    const tomorrow =
      monthSchedule.find((item) => item.dateKey === tomorrowKey) ??
      nextMonthDays.find((item) => item.dateKey === tomorrowKey) ??
      null;
    return { todayTimes: today, tomorrowTimes: tomorrow };
  }, [todayKey, monthSchedule, nextMonthDays]);

  const value: AppContextValue = {
    city,
    setCity,
    settings,
    updateSettings,
    togglePrayerNotification,
    toggleTahajjudReminder,
    enableNotifications,
    monthSchedule,
    todayKey,
    todayTimes,
    tomorrowTimes,
    isLoading,
    isOffline,
    error,
    refreshSchedule,
    scheduledCount,
    nextAlarmSummary,
    cityPickerVisible,
    setCityPickerVisible,
    settingsModalVisible,
    setSettingsModalVisible,
    settingsInitialView,
    openSettings,
    checkinSyncVersion,
    notifyTrackerChanged,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
