import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LivingSkyHero } from '../components/LivingSkyHero';
import { PrayerRow } from '../components/PrayerRow';
import { useApp } from '../context/AppContext';
import { getDailyWisdom } from '../data/dailyWisdom';
import {
  CALCULATION_METHODS,
  formatGregorianDateUz,
  formatHijriDateUz,
  NOTIFIABLE_PRAYERS,
  PRAYER_NAMES_UZ,
  PRAYER_ORDER,
} from '../data/islamicDates';
import { adhanPlayer } from '../services/adhanPlayer';
import { formatDateKey, getNextPrayerInfo, isPrayerPassed } from '../services/prayerApi';
import { readJSON, STORAGE_KEYS, writeJSON } from '../services/storage';
import { getActiveSkyState } from '../theme/skyThemes';
import { useTheme } from '../theme/ThemeContext';
import { NotifiablePrayerKey } from '../types';

type PrayedMap = Record<NotifiablePrayerKey, boolean>;

const EMPTY_PRAYED: PrayedMap = {
  Fajr: false,
  Dhuhr: false,
  Asr: false,
  Maghrib: false,
  Isha: false,
};

export const HomeScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { colors, isDark, toggleTheme } = useTheme();
  const {
    city,
    settings,
    todayTimes,
    tomorrowTimes,
    isLoading,
    isOffline,
    refreshSchedule,
    togglePrayerNotification,
    setCityPickerVisible,
    setSettingsModalVisible,
  } = useApp();

  const [now, setNow] = useState(() => new Date());
  const [refreshing, setRefreshing] = useState(false);
  const [playingAzon, setPlayingAzon] = useState(false);
  const [prayedMap, setPrayedMap] = useState<PrayedMap>(EMPTY_PRAYED);

  const todayKey = formatDateKey(now);

  // Load daily prayer check-off tracker
  useEffect(() => {
    let active = true;
    readJSON<Partial<PrayedMap> | null>(STORAGE_KEYS.PRAYED_PREFIX + todayKey, null).then(
      (saved) => {
        if (!active) return;
        setPrayedMap({
          ...EMPTY_PRAYED,
          ...(saved ?? {}),
        });
      }
    );
    return () => {
      active = false;
    };
  }, [todayKey]);

  const togglePrayed = useCallback(
    (key: NotifiablePrayerKey) => {
      setPrayedMap((prev) => {
        const next: PrayedMap = { ...prev, [key]: !prev[key] };
        void writeJSON(STORAGE_KEYS.PRAYED_PREFIX + todayKey, next);
        return next;
      });
    },
    [todayKey]
  );

  // Live 1-second tick for countdown and sky progression
  useEffect(() => {
    const id = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    return adhanPlayer.subscribe(({ playing }) => setPlayingAzon(playing));
  }, []);

  const skyState = useMemo(
    () => getActiveSkyState(todayTimes, now),
    [todayTimes, now.getMinutes()]
  );

  const nextInfo = useMemo(
    () => getNextPrayerInfo(todayTimes, tomorrowTimes, now),
    [todayTimes, tomorrowTimes, now]
  );

  const methodOption = useMemo(
    () => CALCULATION_METHODS.find((m) => m.id === settings.method) ?? CALCULATION_METHODS[0],
    [settings.method]
  );

  const wisdom = useMemo(() => getDailyWisdom(now), [now.getDate()]);

  const hijriLabel = todayTimes
    ? formatHijriDateUz(todayTimes.hijriDay, todayTimes.hijriMonthNumber, todayTimes.hijriYear)
    : '';
  const gregorianLabel = formatGregorianDateUz(
    now.getDate(),
    now.getMonth() + 1,
    now.getFullYear(),
    now.getDay()
  );

  const prayedCount = useMemo(
    () => NOTIFIABLE_PRAYERS.filter((k) => prayedMap[k]).length,
    [prayedMap]
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshSchedule(true);
    setRefreshing(false);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 112 + insets.bottom }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.gold}
            colors={[colors.primary]}
          />
        }
      >
        <LivingSkyHero
          insetTop={insets.top}
          skyState={skyState}
          cityName={city.uzName}
          hijriLabel={hijriLabel}
          gregorianLabel={gregorianLabel}
          nextInfo={nextInfo}
          school={settings.school}
          methodShortName={methodOption.shortName}
          isOffline={isOffline}
          isDark={isDark}
          playingAzon={playingAzon}
          onPressCity={() => setCityPickerVisible(true)}
          onPressAzon={() => adhanPlayer.play(settings.adhanSound)}
          onPressTheme={toggleTheme}
          onPressSettings={() => setSettingsModalVisible(true)}
        />

        {/* Body */}
        <View style={styles.body}>
          {/* Compact Daily Prayer Tracker Card */}
          <View
            style={[
              styles.trackerCard,
              {
                backgroundColor: colors.surface,
                borderColor: prayedCount === 5 ? '#10B981' : colors.border,
              },
            ]}
          >
            <View style={styles.trackerTop}>
              <View style={styles.trackerLeft}>
                <Ionicons
                  name={prayedCount === 5 ? 'checkmark-done-circle' : 'ribbon-outline'}
                  size={19}
                  color={prayedCount === 5 ? '#10B981' : colors.gold}
                />
                <Text style={[styles.trackerTitle, { color: colors.text }]}>
                  Bugungi namozlar
                </Text>
              </View>
              <Text
                style={[
                  styles.trackerCount,
                  { color: prayedCount === 5 ? '#10B981' : colors.primaryLight },
                ]}
              >
                {prayedCount} / 5 o‘qildi
              </Text>
            </View>
            <View style={styles.trackerDots}>
              {NOTIFIABLE_PRAYERS.map((pk) => {
                const done = prayedMap[pk];
                return (
                  <View key={pk} style={styles.trackerDotCol}>
                    <View
                      style={[
                        styles.trackerBar,
                        {
                          backgroundColor: done
                            ? '#10B981'
                            : isDark
                            ? '#173A31'
                            : '#E2ECE6',
                        },
                      ]}
                    />
                    <Text
                      style={[
                        styles.trackerDotLabel,
                        { color: done ? (isDark ? '#6EE7B7' : '#047857') : colors.textMuted },
                      ]}
                      numberOfLines={1}
                    >
                      {PRAYER_NAMES_UZ[pk].slice(0, 4)}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Namoz jadvali
            </Text>
            <Text style={[styles.sectionHint, { color: colors.textMuted }]}>
              Doirani bosib belgilang
            </Text>
          </View>

          {isLoading && !todayTimes ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={[styles.loadingText, { color: colors.textMuted }]}>
                Namoz vaqtlari yuklanmoqda...
              </Text>
            </View>
          ) : (
            PRAYER_ORDER.map((key) => {
              const time = todayTimes?.timings[key] ?? '--:--';
              const isNext = nextInfo ? !nextInfo.isTomorrow && nextInfo.nextKey === key : false;
              const isPassed = isPrayerPassed(key, todayTimes, now);
              const isNotifOn =
                key !== 'Sunrise'
                  ? settings.prayerNotifications[key as NotifiablePrayerKey]
                  : false;
              const isPrayed =
                key !== 'Sunrise' ? prayedMap[key as NotifiablePrayerKey] : false;

              return (
                <PrayerRow
                  key={key}
                  prayerKey={key}
                  time={time}
                  isNext={isNext}
                  isPassed={isPassed}
                  isPrayed={isPrayed}
                  onTogglePrayed={togglePrayed}
                  school={settings.school}
                  isNotificationEnabled={isNotifOn}
                  notificationsMasterEnabled={settings.notificationsEnabled}
                  onToggleNotification={(pk) => {
                    void togglePrayerNotification(pk);
                  }}
                />
              );
            })
          )}

          {/* Modern Daily Wisdom Card */}
          <View
            style={[
              styles.wisdomCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.wisdomHeader}>
              <View style={[styles.wisdomBadge, { backgroundColor: colors.goldSoft }]}>
                <Ionicons name="sparkles" size={13} color={colors.goldText} />
                <Text style={[styles.wisdomBadgeText, { color: colors.goldText }]}>
                  Kun hikmati
                </Text>
              </View>
            </View>
            {wisdom.arabic ? (
              <Text style={[styles.wisdomArabic, { color: colors.primary }]}>
                {wisdom.arabic}
              </Text>
            ) : null}
            <Text style={[styles.wisdomText, { color: colors.text }]}>“{wisdom.text}”</Text>
            <Text style={[styles.wisdomSource, { color: colors.textMuted }]}>
              — {wisdom.source}
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  trackerCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 15,
    paddingVertical: 13,
    marginBottom: 18,
    elevation: 2,
    shadowColor: '#064E3B',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  trackerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  trackerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  trackerTitle: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  trackerCount: {
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  trackerDots: {
    flexDirection: 'row',
    gap: 8,
  },
  trackerDotCol: {
    flex: 1,
    alignItems: 'center',
  },
  trackerBar: {
    width: '100%',
    height: 6,
    borderRadius: 99,
    marginBottom: 4,
  },
  trackerDotLabel: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 17.5,
    fontWeight: '800',
  },
  sectionHint: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  loadingWrap: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 10,
  },
  loadingText: {
    fontSize: 14,
  },
  wisdomCard: {
    marginTop: 10,
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    elevation: 2,
    shadowColor: '#064E3B',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  wisdomHeader: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  wisdomBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 99,
  },
  wisdomBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  wisdomArabic: {
    fontSize: 22,
    lineHeight: 36,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: 8,
    fontWeight: '600',
  },
  wisdomText: {
    fontSize: 14.5,
    lineHeight: 22,
    fontStyle: 'italic',
    fontWeight: '500',
  },
  wisdomSource: {
    fontSize: 12.5,
    marginTop: 8,
    fontWeight: '600',
    textAlign: 'right',
  },
});
