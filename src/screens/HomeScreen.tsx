import React, { useEffect, useMemo, useState } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import { CountdownCard } from '../components/CountdownCard';
import { IslamicPatternHeader } from '../components/IslamicPatternHeader';
import { PrayerRow } from '../components/PrayerRow';
import { useApp } from '../context/AppContext';
import { getDailyWisdom } from '../data/dailyWisdom';
import {
  CALCULATION_METHODS,
  formatGregorianDateUz,
  formatHijriDateUz,
  PRAYER_ORDER,
} from '../data/islamicDates';
import { adhanPlayer } from '../services/adhanPlayer';
import { getNextPrayerInfo, isPrayerPassed } from '../services/prayerApi';
import { useTheme } from '../theme/ThemeContext';
import { NotifiablePrayerKey } from '../types';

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

  // Live 1-second tick for countdown
  useEffect(() => {
    const id = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    return adhanPlayer.subscribe(({ playing }) => setPlayingAzon(playing));
  }, []);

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

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshSchedule(true);
    setRefreshing(false);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 28 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.gold}
            colors={[colors.primary]}
          />
        }
      >
        <IslamicPatternHeader
          style={{
            paddingTop: insets.top + 12,
            paddingHorizontal: 18,
            paddingBottom: 22,
            borderBottomLeftRadius: 28,
            borderBottomRightRadius: 28,
          }}
        >
          {/* Top bar: City selector + quick actions */}
          <View style={styles.topBar}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setCityPickerVisible(true)}
              style={styles.cityPill}
            >
              <Ionicons name="location" size={16} color="#FDE68A" />
              <Text style={styles.cityText} numberOfLines={1}>
                {city.uzName}
              </Text>
              <Ionicons name="chevron-down" size={15} color="rgba(255,255,255,0.85)" />
            </TouchableOpacity>

            <View style={styles.actions}>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={toggleTheme}
                style={styles.iconBtn}
              >
                <Ionicons
                  name={isDark ? 'sunny-outline' : 'moon-outline'}
                  size={19}
                  color="#FFFFFF"
                />
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => setSettingsModalVisible(true)}
                style={styles.iconBtn}
              >
                <Ionicons name="settings-outline" size={19} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Dates */}
          <View style={styles.dateBlock}>
            {hijriLabel ? <Text style={styles.hijriDate}>{hijriLabel}</Text> : null}
            <Text style={styles.gregorianDate}>{gregorianLabel}</Text>
          </View>

          {/* Live Countdown Card */}
          <CountdownCard
            nextInfo={nextInfo}
            methodShortName={methodOption.shortName}
            school={settings.school}
            isOffline={isOffline}
          />
        </IslamicPatternHeader>

        {/* Body */}
        <View style={styles.body}>
          {/* Header Row + Azon quick preview button */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Bugungi namoz vaqtlari
            </Text>
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => adhanPlayer.play(settings.adhanSound)}
              style={[
                styles.azonBtn,
                {
                  backgroundColor: playingAzon ? colors.danger : colors.surfaceAlt,
                  borderColor: playingAzon ? colors.danger : colors.border,
                },
              ]}
            >
              <Ionicons
                name={playingAzon ? 'stop-circle' : 'volume-high-outline'}
                size={15}
                color={playingAzon ? '#FFFFFF' : colors.primary}
              />
              <Text
                style={[
                  styles.azonBtnText,
                  { color: playingAzon ? '#FFFFFF' : colors.primary },
                ]}
              >
                {playingAzon ? 'To‘xtatish' : 'Azon'}
              </Text>
            </TouchableOpacity>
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

              return (
                <PrayerRow
                  key={key}
                  prayerKey={key}
                  time={time}
                  isNext={isNext}
                  isPassed={isPassed}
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

          {/* Daily Wisdom Card */}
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  cityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    maxWidth: '68%',
  },
  cityText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  dateBlock: {
    marginTop: 14,
  },
  hijriDate: {
    color: '#FDE68A',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  gregorianDate: {
    color: 'rgba(236, 253, 245, 0.85)',
    fontSize: 13.5,
    marginTop: 2,
    fontWeight: '500',
  },
  body: {
    paddingHorizontal: 16,
    paddingTop: 18,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17.5,
    fontWeight: '800',
  },
  azonBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1,
  },
  azonBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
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
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  wisdomHeader: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  wisdomBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  wisdomBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  wisdomArabic: {
    fontSize: 21,
    lineHeight: 34,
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
