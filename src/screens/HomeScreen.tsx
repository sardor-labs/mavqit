import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { AstrolabeClockHero } from '../components/AstrolabeClockHero';
import { PrayerRow } from '../components/PrayerRow';
import { useApp } from '../context/AppContext';
import { getDailyWisdom } from '../data/dailyWisdom';
import {
  formatGregorianDateUz,
  formatHijriDateUz,
  getFastingDayInfo,
  NOTIFIABLE_PRAYERS,
  PRAYER_NAMES_UZ,
  PRAYER_ORDER,
} from '../data/islamicDates';
import {
  formatDateKey,
  getNextPrayerInfo,
  getTahajjudInfo,
  isPrayerPassed,
} from '../services/prayerApi';
import {
  DayPrayerStatusMap,
  EMPTY_DAY_STATUS,
  readDayPrayerStatuses,
  readQazoCounts,
  writeDayPrayerStatuses,
  writeQazoCounts,
} from '../services/prayerTracker';
import { useTheme } from '../theme/ThemeContext';
import { NotifiablePrayerKey } from '../types';

export const HomeScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const {
    city,
    settings,
    todayKey: ctxTodayKey,
    todayTimes,
    tomorrowTimes,
    isLoading,
    isOffline,
    refreshSchedule,
    togglePrayerNotification,
    toggleTahajjudReminder,
    setCityPickerVisible,
    openSettings,
    checkinSyncVersion,
    notifyTrackerChanged,
  } = useApp();

  const [now, setNow] = useState(() => new Date());
  const [refreshing, setRefreshing] = useState(false);
  const [statusMap, setStatusMap] = useState<DayPrayerStatusMap>(EMPTY_DAY_STATUS);

  const todayKey = formatDateKey(now);

  useEffect(() => {
    let active = true;
    readDayPrayerStatuses(todayKey).then((saved) => {
      if (!active) return;
      setStatusMap(saved);
    });
    return () => {
      active = false;
    };
  }, [todayKey, checkinSyncVersion]);

  const togglePrayed = useCallback(
    (key: NotifiablePrayerKey) => {
      void (async () => {
        const prev = statusMap[key];
        const nextStatus = prev === 'yes' ? null : 'yes';
        const next: DayPrayerStatusMap = { ...statusMap, [key]: nextStatus };
        setStatusMap(next);
        await writeDayPrayerStatuses(todayKey, next);

        if (prev === 'no' && nextStatus === 'yes') {
          const qazo = await readQazoCounts();
          if (qazo[key] > 0) {
            await writeQazoCounts({ ...qazo, [key]: Math.max(0, qazo[key] - 1) });
          }
        }
        notifyTrackerChanged();
      })();
    },
    [statusMap, todayKey, notifyTrackerChanged]
  );

  useEffect(() => {
    const id = setInterval(() => {
      setNow(new Date());
    }, 15000);
    return () => clearInterval(id);
  }, []);

  const nextInfo = useMemo(
    () => getNextPrayerInfo(todayTimes, tomorrowTimes, now),
    [todayTimes, tomorrowTimes, now]
  );

  const fastingInfo = useMemo(
    () => getFastingDayInfo(todayTimes),
    [todayTimes]
  );

  const tahajjudInfo = useMemo(
    () => getTahajjudInfo(todayTimes, tomorrowTimes),
    [todayTimes, tomorrowTimes]
  );

  const wisdom = useMemo(() => getDailyWisdom(now), [ctxTodayKey]);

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
    () => NOTIFIABLE_PRAYERS.filter((k) => statusMap[k] === 'yes').length,
    [statusMap]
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
        contentContainerStyle={{ paddingBottom: 24 }}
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
          fastingInfo={fastingInfo}
          notificationsEnabled={settings.notificationsEnabled}
          onPressCity={() => setCityPickerVisible(true)}
          onPressNotifications={() => openSettings('notifications')}
          onPressSettings={() => openSettings('main')}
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
              const prayerStatus =
                key !== 'Sunrise' ? statusMap[key as NotifiablePrayerKey] : null;

              return (
                <PrayerRow
                  key={key}
                  prayerKey={key}
                  time={time}
                  isNext={isNext}
                  isPassed={isPassed}
                  prayerStatus={prayerStatus}
                  onTogglePrayed={togglePrayed}
                  school={settings.school}
                  isFastingDay={Boolean(fastingInfo)}
                  isNotificationEnabled={isNotifOn}
                  notificationsMasterEnabled={settings.notificationsEnabled}
                  onToggleNotification={handleTogglePrayerNotif}
                />
              );
            })
          )}

          {/* Tahajjud Time & Quick Reminder Card */}
          {tahajjudInfo && (
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => openSettings('notifications')}
              style={[
                styles.tahajjudCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: settings.tahajjudReminderEnabled
                    ? '#818CF8'
                    : colors.border,
                  borderWidth: settings.tahajjudReminderEnabled ? 1.3 : 1,
                },
              ]}
            >
              <View style={styles.tahajjudLeft}>
                <View style={styles.tahajjudIconBox}>
                  <Ionicons name="moon-outline" size={18} color="#818CF8" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.tahajjudTitle, { color: colors.text }]}>
                    Tahajjud vaqti
                  </Text>
                  <Text style={[styles.tahajjudSub, { color: colors.textMuted }]} numberOfLines={1}>
                    {settings.tahajjudReminderEnabled && settings.tahajjudCustomTime
                      ? `Eslatma: ${settings.tahajjudCustomTime} · Yarim tun: ${tahajjudInfo.midnight}`
                      : `Oxirgi uchdan bir · Yarim tun: ${tahajjudInfo.midnight}`}
                  </Text>
                </View>
              </View>

              <View style={styles.tahajjudRight}>
                <Text style={[styles.tahajjudTime, { color: colors.goldText }]}>
                  {tahajjudInfo.start} – {tahajjudInfo.end}
                </Text>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => void toggleTahajjudReminder()}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  style={[
                    styles.tahajjudBell,
                    {
                      backgroundColor: settings.tahajjudReminderEnabled
                        ? 'rgba(129, 140, 248, 0.2)'
                        : colors.surfaceAlt,
                      borderColor: settings.tahajjudReminderEnabled
                        ? '#818CF8'
                        : colors.border,
                    },
                  ]}
                >
                  <Ionicons
                    name={
                      settings.tahajjudReminderEnabled
                        ? 'notifications'
                        : 'notifications-off-outline'
                    }
                    size={16}
                    color={
                      settings.tahajjudReminderEnabled
                        ? '#818CF8'
                        : colors.textMuted
                    }
                  />
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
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
                <MaterialCommunityIcons name="book-open-variant" size={13} color={colors.goldText} />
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
  tahajjudCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    paddingVertical: 11,
    paddingHorizontal: 13,
    marginTop: 4,
    gap: 8,
  },
  tahajjudLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  tahajjudIconBox: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: 'rgba(129, 140, 248, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tahajjudTitle: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  tahajjudSub: {
    fontSize: 11,
    marginTop: 1,
  },
  tahajjudRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tahajjudTime: {
    fontSize: 12.5,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  tahajjudBell: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
    fontFamily: 'UthmanicHafs',
    fontWeight: 'normal',
    fontSize: 22,
    lineHeight: 38,
    textAlign: 'right',
    writingDirection: 'rtl',
    includeFontPadding: true,
    marginBottom: 6,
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
