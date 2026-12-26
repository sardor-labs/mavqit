import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { IslamicPatternHeader } from '../components/IslamicPatternHeader';
import { useApp } from '../context/AppContext';
import {
  GREGORIAN_MONTHS_UZ,
  HIJRI_MONTHS_UZ,
  ISLAMIC_EVENTS,
  WEEKDAYS_SHORT_UZ,
} from '../data/islamicDates';
import { fetchMonthlySchedule, formatDateKey } from '../services/prayerApi';
import { getActiveSkyState } from '../theme/skyThemes';
import { useTheme } from '../theme/ThemeContext';
import { DayPrayerTimes } from '../types';

export const CalendarScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { city, settings, todayTimes } = useApp();
  const skyTheme = getActiveSkyState(todayTimes).theme;

  const now = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => formatDateKey(now), [now]);

  const [tab, setTab] = useState<'schedule' | 'events'>('schedule');
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth() + 1); // 1..12
  const [days, setDays] = useState<DayPrayerTimes[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchMonthlySchedule(city, viewYear, viewMonth, settings.method, settings.school, false).then(
      (res) => {
        if (!active) return;
        setDays(res.days);
        setIsOffline(res.isOffline);
        setLoading(false);
      }
    );
    return () => {
      active = false;
    };
  }, [city, viewYear, viewMonth, settings.method, settings.school]);

  const changeMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth - 1 + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth() + 1);
  };

  const resetToday = () => {
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth() + 1);
  };

  const hijriRangeText = useMemo(() => {
    if (days.length === 0) return '';
    const first = days[0];
    const last = days[days.length - 1];
    const m1 = HIJRI_MONTHS_UZ[(first.hijriMonthNumber - 1) % 12];
    const m2 = HIJRI_MONTHS_UZ[(last.hijriMonthNumber - 1) % 12];
    if (first.hijriMonthNumber === last.hijriMonthNumber) {
      return `${m1} ${first.hijriYear}`;
    }
    return `${m1} – ${m2} ${last.hijriYear}`;
  }, [days]);

  const isCurrentMonthView =
    viewYear === now.getFullYear() && viewMonth === now.getMonth() + 1;

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <IslamicPatternHeader
        gradientColors={skyTheme.headerGradient}
        style={{
          paddingTop: insets.top + 12,
          paddingHorizontal: 18,
          paddingBottom: 18,
          borderBottomLeftRadius: 28,
          borderBottomRightRadius: 28,
        }}
      >
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.headerTitle}>Taqvim va Hijriy sanalar</Text>
            <Text style={styles.headerSub}>{city.uzName}</Text>
          </View>
          {isOffline && (
            <View style={styles.offlineChip}>
              <Text style={styles.offlineChipText}>Oflayn</Text>
            </View>
          )}
        </View>

        {/* Segmented tabs */}
        <View style={styles.segmentWrap}>
          <TouchableOpacity
            onPress={() => setTab('schedule')}
            style={[styles.segmentBtn, tab === 'schedule' && styles.segmentBtnActive]}
          >
            <Text style={[styles.segmentText, tab === 'schedule' && styles.segmentTextActive]}>
              Oylik jadval
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setTab('events')}
            style={[styles.segmentBtn, tab === 'events' && styles.segmentBtnActive]}
          >
            <Text style={[styles.segmentText, tab === 'events' && styles.segmentTextActive]}>
              Muhim sanalar
            </Text>
          </TouchableOpacity>
        </View>
      </IslamicPatternHeader>

      {tab === 'schedule' ? (
        <View style={styles.flex}>
          {/* Month Navigator */}
          <View
            style={[
              styles.monthNav,
              { backgroundColor: colors.surface, borderBottomColor: colors.border },
            ]}
          >
            <TouchableOpacity onPress={() => changeMonth(-1)} style={styles.navArrow}>
              <Ionicons name="chevron-back" size={22} color={colors.primary} />
            </TouchableOpacity>

            <View style={styles.monthLabelWrap}>
              <Text style={[styles.monthTitle, { color: colors.text }]}>
                {GREGORIAN_MONTHS_UZ[viewMonth - 1]} {viewYear}
              </Text>
              <Text style={[styles.monthHijri, { color: colors.goldText }]}>
                {hijriRangeText}
              </Text>
            </View>

            <TouchableOpacity onPress={() => changeMonth(1)} style={styles.navArrow}>
              <Ionicons name="chevron-forward" size={22} color={colors.primary} />
            </TouchableOpacity>

            {!isCurrentMonthView && (
              <TouchableOpacity
                onPress={resetToday}
                style={[styles.todayBtn, { backgroundColor: colors.surfaceAlt }]}
              >
                <Text style={[styles.todayBtnText, { color: colors.primary }]}>Bugun</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Table Column Header */}
          <View
            style={[
              styles.tableHeader,
              {
                backgroundColor: isDark ? '#0B241E' : '#E8F2EC',
                borderBottomColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.thDay, { color: colors.textMuted }]}>Kun</Text>
            <Text style={[styles.thTime, { color: colors.textMuted }]}>Bom.</Text>
            <Text style={[styles.thTime, { color: colors.textMuted }]}>Quy.</Text>
            <Text style={[styles.thTime, { color: colors.textMuted }]}>Pesh.</Text>
            <Text style={[styles.thTime, { color: colors.textMuted }]}>Asr</Text>
            <Text style={[styles.thTime, { color: colors.textMuted }]}>Shom</Text>
            <Text style={[styles.thTime, { color: colors.textMuted }]}>Xuft.</Text>
          </View>

          {loading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : (
            <FlatList
              data={days}
              keyExtractor={(item) => item.dateKey}
              contentContainerStyle={{ paddingBottom: 112 + insets.bottom }}
              renderItem={({ item, index }) => {
                const isToday = item.dateKey === todayKey;
                const isFriday = item.weekdayIndex === 5;
                const rowBg = isToday
                  ? isDark
                    ? '#114234'
                    : '#DCF3E6'
                  : index % 2 === 1
                  ? isDark
                    ? 'rgba(255,255,255,0.025)'
                    : 'rgba(6,95,70,0.025)'
                  : colors.bg;

                return (
                  <View
                    style={[
                      styles.tr,
                      {
                        backgroundColor: rowBg,
                        borderBottomColor: colors.border,
                        borderLeftColor: isToday ? colors.gold : 'transparent',
                        borderLeftWidth: isToday ? 4 : 0,
                      },
                    ]}
                  >
                    <View style={styles.tdDay}>
                      <Text
                        style={[
                          styles.dayNum,
                          {
                            color: isToday
                              ? colors.primary
                              : isFriday
                              ? colors.goldText
                              : colors.text,
                            fontWeight: isToday || isFriday ? '800' : '600',
                          },
                        ]}
                      >
                        {item.gregorianDay}
                      </Text>
                      <Text style={[styles.daySub, { color: colors.textMuted }]}>
                        {WEEKDAYS_SHORT_UZ[item.weekdayIndex]} · {item.hijriDay}
                      </Text>
                    </View>
                    <Text style={[styles.tdTime, { color: colors.text }]}>{item.timings.Fajr}</Text>
                    <Text style={[styles.tdTime, { color: colors.textMuted }]}>
                      {item.timings.Sunrise}
                    </Text>
                    <Text style={[styles.tdTime, { color: colors.text }]}>{item.timings.Dhuhr}</Text>
                    <Text style={[styles.tdTime, { color: colors.text }]}>{item.timings.Asr}</Text>
                    <Text
                      style={[
                        styles.tdTime,
                        { color: isToday ? colors.goldText : colors.text, fontWeight: isToday ? '800' : '600' },
                      ]}
                    >
                      {item.timings.Maghrib}
                    </Text>
                    <Text style={[styles.tdTime, { color: colors.text }]}>{item.timings.Isha}</Text>
                  </View>
                );
              }}
            />
          )}
        </View>
      ) : (
        <ScrollView contentContainerStyle={[styles.eventsList, { paddingBottom: 112 + insets.bottom }]}>
          {todayTimes && (
            <View
              style={[
                styles.currentHijriBanner,
                { backgroundColor: colors.goldSoft, borderColor: colors.gold },
              ]}
            >
              <Ionicons name="moon" size={22} color={colors.goldText} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.bannerLabel, { color: colors.goldText }]}>
                  Bugungi hijriy sana
                </Text>
                <Text style={[styles.bannerValue, { color: colors.text }]}>
                  {todayTimes.hijriDay}{' '}
                  {HIJRI_MONTHS_UZ[(todayTimes.hijriMonthNumber - 1) % 12]},{' '}
                  {todayTimes.hijriYear}-yil
                </Text>
              </View>
            </View>
          )}

          {ISLAMIC_EVENTS.map((ev) => {
            const isThisMonth = todayTimes?.hijriMonthNumber === ev.hijriMonth;
            const monthName = HIJRI_MONTHS_UZ[(ev.hijriMonth - 1) % 12];
            return (
              <View
                key={ev.id}
                style={[
                  styles.eventCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: isThisMonth ? colors.gold : colors.border,
                    borderWidth: isThisMonth ? 1.5 : 1,
                  },
                ]}
              >
                <View
                  style={[
                    styles.eventDateBox,
                    {
                      backgroundColor: ev.isMajor ? colors.primary : colors.surfaceAlt,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.eventDay,
                      { color: ev.isMajor ? '#FDE68A' : colors.primary },
                    ]}
                  >
                    {ev.hijriDay}
                  </Text>
                  <Text
                    style={[
                      styles.eventMonth,
                      { color: ev.isMajor ? '#FFFFFF' : colors.textMuted },
                    ]}
                    numberOfLines={1}
                  >
                    {monthName.slice(0, 6)}
                  </Text>
                </View>
                <View style={styles.eventInfo}>
                  <View style={styles.eventTitleRow}>
                    <Text style={[styles.eventTitle, { color: colors.text }]}>{ev.title}</Text>
                    {isThisMonth && (
                      <View style={[styles.thisMonthTag, { backgroundColor: colors.gold }]}>
                        <Text style={styles.thisMonthTagText}>Shu oyda</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.eventMeta, { color: colors.primaryLight }]}>
                    {ev.hijriDay}-{monthName}
                  </Text>
                  <Text style={[styles.eventDesc, { color: colors.textMuted }]}>
                    {ev.description}
                  </Text>
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  headerSub: {
    color: 'rgba(236,253,245,0.82)',
    fontSize: 13,
    marginTop: 2,
  },
  offlineChip: {
    backgroundColor: 'rgba(245, 158, 11, 0.28)',
    borderWidth: 1,
    borderColor: '#F59E0B',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 99,
  },
  offlineChipText: {
    color: '#FDE68A',
    fontSize: 11,
    fontWeight: '700',
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 12,
    padding: 3,
    marginTop: 14,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: '#FFFFFF',
  },
  segmentText: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 13.5,
    fontWeight: '700',
  },
  segmentTextActive: {
    color: '#064E3B',
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  navArrow: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabelWrap: {
    flex: 1,
    alignItems: 'center',
  },
  monthTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  monthHijri: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 1,
  },
  todayBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 4,
  },
  todayBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
  },
  thDay: { width: 58, fontSize: 11, fontWeight: '700', paddingLeft: 4 },
  thTime: { flex: 1, fontSize: 11, fontWeight: '700', textAlign: 'center' },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 50 },
  tr: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tdDay: { width: 58, paddingLeft: 4 },
  dayNum: { fontSize: 14 },
  daySub: { fontSize: 10, marginTop: 1 },
  tdTime: {
    flex: 1,
    fontSize: 12,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
    fontWeight: '600',
  },
  eventsList: {
    padding: 16,
    paddingBottom: 32,
  },
  currentHijriBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  bannerLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  bannerValue: {
    fontSize: 17,
    fontWeight: '800',
    marginTop: 2,
  },
  eventCard: {
    flexDirection: 'row',
    borderRadius: 16,
    padding: 13,
    marginBottom: 10,
    gap: 12,
  },
  eventDateBox: {
    width: 58,
    height: 58,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventDay: {
    fontSize: 20,
    fontWeight: '800',
  },
  eventMonth: {
    fontSize: 10.5,
    fontWeight: '600',
    marginTop: 1,
  },
  eventInfo: { flex: 1 },
  eventTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  eventTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  thisMonthTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  thisMonthTagText: {
    color: '#0B1F19',
    fontSize: 9.5,
    fontWeight: '800',
  },
  eventMeta: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  eventDesc: {
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 4,
  },
});
