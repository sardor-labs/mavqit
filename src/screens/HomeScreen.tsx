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
import { AstrolabeClockHero } from '../components/AstrolabeClockHero';
import { PrayerRow } from '../components/PrayerRow';
import { useApp } from '../context/AppContext';
import { getDailyWisdom } from '../data/dailyWisdom';
import {
  formatGregorianDateUz,
  formatHijriDateUz,
  NOTIFIABLE_PRAYERS,
  PRAYER_ORDER,
} from '../data/islamicDates';
import { adhanPlayer } from '../services/adhanPlayer';
import { formatDateKey, getNextPrayerInfo, isPrayerPassed } from '../services/prayerApi';
import { readJSON, STORAGE_KEYS, writeJSON } from '../services/storage';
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
  const { colors } = useTheme();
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

  useEffect(() => {
    const id = setInterval(() => {
      setNow(new Date());
    }, 15000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    return adhanPlayer.subscribe(({ playing }) => setPlayingAzon(playing));
  }, []);

  const nextInfo = useMemo(
    () => getNextPrayerInfo(todayTimes, tomorrowTimes, now),
    [todayTimes, tomorrowTimes, now]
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

  const handleTogglePrayerNotif = useCallback(
    (pk: NotifiablePrayerKey) => {
      void togglePrayerNotification(pk);
    },
    [togglePrayerNotification]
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
            colors={[colors.gold]}
          />
        }
      >
        <AstrolabeClockHero
          insetTop={insets.top}
          cityName={city.uzName}
          hijriLabel={hijriLabel}
          gregorianLabel={gregorianLabel}
          todayTimes={todayTimes}
          tomorrowTimes={tomorrowTimes}
          nextInfo={nextInfo}
          now={now}
          school={settings.school}
          isOffline={isOffline}
          playingAzon={playingAzon}
          onPressCity={() => setCityPickerVisible(true)}
          onPressAzon={() => adhanPlayer.play(settings.adhanSound)}
          onPressSettings={() => setSettingsModalVisible(true)}
        />

        <View style={styles.body}>
          {/* Slim Gold Daily Tracker Header */}
          <View style={styles.trackerHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Namoz vaqtlari
            </Text>
            <View
              style={[
                styles.trackerPill,
                {
                  backgroundColor:
                    prayedCount === 5 ? 'rgba(52,211,153,0.16)' : colors.goldSoft,
                  borderColor: prayedCount === 5 ? '#34D399' : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.trackerPillText,
                  { color: prayedCount === 5 ? '#34D399' : colors.goldText },
                ]}
              >
                {prayedCount} / 5 o‘qildi
              </Text>
            </View>
          </View>

          {isLoading && !todayTimes ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="large" color={colors.gold} />
              <Text style={[styles.loadingText, { color: colors.textMuted }]}>
                Yuklanmoqda...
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
                  onToggleNotification={handleTogglePrayerNotif}
                />
              );
            })
          )}

          {/* Obsidian & Gold Daily Wisdom Card */}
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
                <Ionicons name="sparkles" size={12} color={colors.goldText} />
                <Text style={[styles.wisdomBadgeText, { color: colors.goldText }]}>
                  Kun hikmati
                </Text>
              </View>
            </View>
            {wisdom.arabic ? (
              <Text style={[styles.wisdomArabic, { color: colors.goldText }]}>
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
    paddingTop: 14,
  },
  trackerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  trackerPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    borderWidth: 1,
  },
  trackerPillText: {
    fontSize: 11.5,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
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
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
  },
  wisdomHeader: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  wisdomBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: 99,
  },
  wisdomBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  wisdomArabic: {
    fontSize: 21,
    lineHeight: 35,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: 6,
    fontWeight: '600',
  },
  wisdomText: {
    fontSize: 14,
    lineHeight: 21,
    fontStyle: 'italic',
  },
  wisdomSource: {
    fontSize: 12,
    marginTop: 8,
    fontWeight: '600',
    textAlign: 'right',
  },
});
