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
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { PrayerTrackerPanel } from '../components/PrayerTrackerPanel';
import { useApp } from '../context/AppContext';
import {
  GREGORIAN_MONTHS_UZ,
  HIJRI_MONTHS_UZ,
  ISLAMIC_EVENTS,
  PRAYER_NAMES_UZ,
  PRAYER_ORDER,
  WEEKDAYS_SHORT_UZ,
} from '../data/islamicDates';
import { fetchMonthlySchedule, formatDateKey } from '../services/prayerApi';
import { useTheme } from '../theme/ThemeContext';
import { DayPrayerTimes } from '../types';

const UZ_WEEK_HEADERS = ['D', 'S', 'Ch', 'P', 'J', 'Sh', 'Y'];

/** Simple SVG moon phase indicator based on Hijri day (1..30) */
const MoonPhaseIcon: React.FC<{ hijriDay: number; size?: number }> = ({
  hijriDay,
  size = 44,
}) => {
  // 1..15 waxing, 15 full, 16..30 waning
  const norm = Math.max(1, Math.min(30, hijriDay));
  const phase = norm / 30;
  // Crisp crescent/gibbous approximation using inner elliptical curve
  const isWaxing = phase <= 0.5;
  const k = Math.cos(phase * 2 * Math.PI); // 1 new -> -1 full -> 1 new
  const rx = Math.abs(k) * 16;
  const sweepInner = k > 0 ? (isWaxing ? 0 : 1) : isWaxing ? 1 : 0;
  const sweepOuter = isWaxing ? 1 : 0;

  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Circle cx={20} cy={20} r={17} fill="#0F1015" stroke="#E5B94C" strokeWidth={1.3} />
      <Path
        d={`M 20 4 A 16 16 0 1 ${sweepOuter} 20 36 A ${rx.toFixed(1)} 16 0 1 ${sweepInner} 20 4 Z`}
        fill="#F5D576"
      />
    </Svg>
  );
};

export const CalendarScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { city, settings, todayKey, todayTimes } = useApp();

  const now = useMemo(() => {
    const [y, m, d] = todayKey.split('-').map(Number);
    return new Date(y, m - 1, d);
  }, [todayKey]);

  const [tab, setTab] = useState<'grid' | 'table' | 'tracker'>('grid');
  const [showRamadanCard, setShowRamadanCard] = useState(false);
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth() + 1); // 1..12
  const [days, setDays] = useState<DayPrayerTimes[]>([]);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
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
        const hasToday = res.days.some((d) => d.dateKey === todayKey);
        setSelectedDateKey(hasToday ? todayKey : res.days[0]?.dateKey ?? todayKey);
      }
    );
    return () => {
      active = false;
    };
  }, [city, viewYear, viewMonth, settings.method, settings.school, todayKey]);

  const changeMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth - 1 + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth() + 1);
  };

  const resetToday = () => {
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth() + 1);
    setSelectedDateKey(todayKey);
  };

  const selectedDay = useMemo(
    () => days.find((d) => d.dateKey === selectedDateKey) ?? todayTimes ?? days[0] ?? null,
    [days, selectedDateKey, todayTimes]
  );

  // Monday-first grid cells
  const gridCells = useMemo(() => {
    if (days.length === 0) return [];
    const firstDayDate = new Date(viewYear, viewMonth - 1, 1);
    const leadingBlanks = (firstDayDate.getDay() + 6) % 7; // Mon=0..Sun=6
    const cells: Array<DayPrayerTimes | null> = Array(leadingBlanks).fill(null);
    for (const d of days) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [days, viewYear, viewMonth]);

  const hijriHero = useMemo(() => {
    const ref = selectedDay ?? todayTimes ?? days[0];
    if (!ref) return { title: '', day: 15 };
    const mName = HIJRI_MONTHS_UZ[(ref.hijriMonthNumber - 1) % 12];
    return {
      title: `${ref.hijriDay} ${mName} ${ref.hijriYear}`,
      day: ref.hijriDay,
    };
  }, [selectedDay, todayTimes, days]);

  const upcomingEvents = useMemo(() => {
    const curMonth = todayTimes?.hijriMonthNumber ?? 1;
    const sorted = [...ISLAMIC_EVENTS].sort((a, b) => {
      const distA = (a.hijriMonth - curMonth + 12) % 12;
      const distB = (b.hijriMonth - curMonth + 12) % 12;
      if (distA !== distB) return distA - distB;
      return a.hijriDay - b.hijriDay;
    });
    return sorted.slice(0, 5);
  }, [todayTimes]);

  const countdownCards = useMemo(() => {
    const curM = todayTimes?.hijriMonthNumber ?? 1;
    const curD = todayTimes?.hijriDay ?? 1;
    const daysUntil = (targetM: number, targetD: number) => {
      let monthDiff = (targetM - curM + 12) % 12;
      let diff = Math.round(monthDiff * 29.53) + (targetD - curD);
      if (diff <= 0) {
        diff = Math.round(12 * 29.53) + diff;
      }
      return Math.max(1, diff);
    };

    const candidates = ISLAMIC_EVENTS.map((ev) => ({
      ...ev,
      daysLeft: daysUntil(ev.hijriMonth, ev.hijriDay),
    })).sort((a, b) => a.daysLeft - b.daysLeft);

    const nearest = candidates[0] ?? null;
    const ramadanDays = curM === 9 ? 0 : daysUntil(9, 1);

    return {
      nearest: nearest
        ? {
            eyebrow: 'YAQIN MUBORAK KECHA',
            title: nearest.title,
            sub: `${nearest.hijriDay} ${HIJRI_MONTHS_UZ[(nearest.hijriMonth - 1) % 12]} · Bosib Ramazonni ko‘ring ›`,
            days: nearest.daysLeft,
          }
        : null,
      ramadan: {
        eyebrow: curM === 9 ? 'MUBORAK OY' : 'RAMAZON OYI',
        title: curM === 9 ? 'Ramazon davom etmoqda' : 'Ramazon oyi boshlanishi',
        sub:
          curM === 9
            ? `${curD}-Ramazon · Alloh ibodatingizni qabul qilsin`
            : '1 Ramazon · Bosib yaqin kechani ko‘ring ›',
        days: ramadanDays,
      },
    };
  }, [todayTimes]);

  const activeCountdown = showRamadanCard
    ? countdownCards.ramadan
    : countdownCards.nearest ?? countdownCards.ramadan;

  const shishaActiveBg = isDark ? 'rgba(52, 211, 153, 0.18)' : 'rgba(6, 95, 70, 0.12)';
  const shishaActiveBorder = isDark ? 'rgba(153, 246, 228, 0.45)' : 'rgba(6, 95, 70, 0.35)';
  const shishaAccent = isDark ? '#99F6E4' : '#065F46';

  const isCurrentMonth = viewYear === now.getFullYear() && viewMonth === now.getMonth() + 1;

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <View
        style={[
          styles.topArea,
          { paddingTop: insets.top + 14 },
        ]}
      >
        {/* Header Row */}
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: colors.text }]}>Taqvim</Text>
          <View style={styles.headerRight}>
            {isOffline && (
              <View style={[styles.offlineChip, { backgroundColor: colors.goldSoft, borderColor: colors.border }]}>
                <Text style={[styles.offlineText, { color: colors.goldText }]}>Oflayn</Text>
              </View>
            )}
            {!isCurrentMonth && (
              <TouchableOpacity
                onPress={resetToday}
                style={[styles.todayPill, { backgroundColor: colors.goldSoft, borderColor: colors.gold }]}
              >
                <Text style={[styles.todayPillText, { color: colors.goldText }]}>Bugun</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Segmented Control: Oy | Jadval | Kuzatuv */}
        <View
          style={[
            styles.segment,
            {
              backgroundColor: isDark ? 'rgba(10, 24, 28, 0.85)' : colors.surface,
              borderColor: isDark ? 'rgba(153, 246, 228, 0.18)' : colors.border,
            },
          ]}
        >
          <TouchableOpacity
            onPress={() => setTab('grid')}
            style={[
              styles.segBtn,
              tab === 'grid' && { backgroundColor: shishaActiveBg, borderColor: shishaActiveBorder, borderWidth: 1 },
            ]}
          >
            <Text style={[styles.segText, { color: tab === 'grid' ? shishaAccent : colors.textMuted }]}>
              Oy
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setTab('table')}
            style={[
              styles.segBtn,
              tab === 'table' && { backgroundColor: shishaActiveBg, borderColor: shishaActiveBorder, borderWidth: 1 },
            ]}
          >
            <Text style={[styles.segText, { color: tab === 'table' ? shishaAccent : colors.textMuted }]}>
              Jadval
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setTab('tracker')}
            style={[
              styles.segBtn,
              tab === 'tracker' && { backgroundColor: shishaActiveBg, borderColor: shishaActiveBorder, borderWidth: 1 },
            ]}
          >
            <Text style={[styles.segText, { color: tab === 'tracker' ? shishaAccent : colors.textMuted }]}>
              Kuzatuv
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {tab === 'tracker' ? (
        <PrayerTrackerPanel />
      ) : tab === 'grid' ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: 112 + insets.bottom }]}
        >
          {/* Sacred Night / Ramadan Countdown Card */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => {
              void Haptics.selectionAsync();
              setShowRamadanCard((v) => !v);
            }}
            style={styles.sacredWrap}
          >
            <LinearGradient
              colors={
                isDark
                  ? ['rgba(16, 48, 46, 0.78)', 'rgba(29, 26, 18, 0.78)']
                  : ['rgba(236, 247, 244, 0.95)', 'rgba(253, 245, 222, 0.95)']
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[
                styles.sacredCard,
                { borderColor: isDark ? 'rgba(229, 185, 76, 0.45)' : 'rgba(166, 120, 30, 0.35)' },
              ]}
            >
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={[styles.sacredEyebrow, { color: colors.goldText }]}>
                  {activeCountdown.eyebrow}
                </Text>
                <Text style={[styles.sacredTitle, { color: colors.text }]} numberOfLines={1}>
                  {activeCountdown.title}
                </Text>
                <Text style={[styles.sacredSub, { color: colors.textMuted }]} numberOfLines={1}>
                  {activeCountdown.sub}
                </Text>
              </View>
              <View
                style={[
                  styles.sacredBadge,
                  {
                    backgroundColor: isDark ? 'rgba(0, 0, 0, 0.35)' : 'rgba(255, 255, 255, 0.78)',
                    borderColor: isDark ? 'rgba(229, 185, 76, 0.55)' : colors.gold,
                  },
                ]}
              >
                <Text style={[styles.sacredDays, { color: colors.goldText }]}>
                  {activeCountdown.days === 0 ? '☾' : activeCountdown.days}
                </Text>
                <Text style={[styles.sacredDaysLbl, { color: colors.textMuted }]}>
                  {activeCountdown.days === 0 ? 'faol' : 'kun qoldi'}
                </Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>

          {/* T-A Moonphase Hero Card */}
          <View
            style={[
              styles.moonCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <MoonPhaseIcon hijriDay={hijriHero.day} size={46} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={[styles.hijriTitle, { color: colors.text }]}>{hijriHero.title}</Text>
              <Text style={[styles.gregSub, { color: colors.textMuted }]}>
                {GREGORIAN_MONTHS_UZ[viewMonth - 1]} {viewYear} · {city.uzName}
              </Text>
            </View>
            <View style={styles.monthArrows}>
              <TouchableOpacity
                onPress={() => changeMonth(-1)}
                style={[styles.arrowBtn, { backgroundColor: colors.surfaceAlt }]}
              >
                <Ionicons name="chevron-back" size={18} color={colors.gold} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => changeMonth(1)}
                style={[styles.arrowBtn, { backgroundColor: colors.surfaceAlt }]}
              >
                <Ionicons name="chevron-forward" size={18} color={colors.gold} />
              </TouchableOpacity>
            </View>
          </View>

          {/* 7-Column Dark Monthly Grid */}
          <View
            style={[
              styles.gridCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.weekHeaderRow}>
              {UZ_WEEK_HEADERS.map((lbl, idx) => (
                <Text
                  key={lbl}
                  style={[
                    styles.weekLbl,
                    { color: idx === 4 ? colors.gold : colors.textMuted },
                  ]}
                >
                  {lbl}
                </Text>
              ))}
            </View>

            {loading ? (
              <ActivityIndicator size="small" color={colors.gold} style={{ marginVertical: 30 }} />
            ) : (
              <View style={styles.gridWrap}>
                {gridCells.map((cell, idx) => {
                  if (!cell) {
                    return <View key={`blank-${idx}`} style={styles.dayCell} />;
                  }
                  const isToday = cell.dateKey === todayKey;
                  const isSel = cell.dateKey === selectedDateKey;
                  const isFriday = cell.weekdayIndex === 5;
                  return (
                    <TouchableOpacity
                      key={cell.dateKey}
                      activeOpacity={0.75}
                      onPress={() => setSelectedDateKey(cell.dateKey)}
                      style={styles.dayCell}
                    >
                      <View
                        style={[
                          styles.dayCircle,
                          isToday && { backgroundColor: colors.gold },
                          !isToday &&
                            isSel && {
                              borderWidth: 1.6,
                              borderColor: colors.gold,
                              backgroundColor: colors.goldSoft,
                            },
                        ]}
                      >
                        <Text
                          style={[
                            styles.dayNum,
                            {
                              color: isToday
                                ? '#050507'
                                : isFriday
                                ? colors.goldText
                                : colors.text,
                              fontWeight: isToday || isSel || isFriday ? '800' : '500',
                            },
                          ]}
                        >
                          {cell.gregorianDay}
                        </Text>
                      </View>
                      <Text style={[styles.hijriTiny, { color: colors.textMuted }]}>
                        {cell.hijriDay}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {/* Selected Day Prayer Times 3x2 Mini-Grid */}
          {selectedDay && (
            <View
              style={[
                styles.selectedCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.selHeader}>
                <Text style={[styles.selTitle, { color: colors.text }]}>
                  {selectedDay.gregorianDay}-{GREGORIAN_MONTHS_UZ[selectedDay.gregorianMonth - 1]} ·{' '}
                  {WEEKDAYS_SHORT_UZ[selectedDay.weekdayIndex]}
                </Text>
                <Text style={[styles.selHijri, { color: colors.goldText }]}>
                  {selectedDay.hijriDay} {HIJRI_MONTHS_UZ[(selectedDay.hijriMonthNumber - 1) % 12]}
                </Text>
              </View>
              <View style={styles.miniGrid}>
                {PRAYER_ORDER.map((pk) => (
                  <View
                    key={pk}
                    style={[
                      styles.miniCell,
                      {
                        backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : colors.surfaceAlt,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.miniName, { color: colors.textMuted }]}>
                      {PRAYER_NAMES_UZ[pk]}
                    </Text>
                    <Text style={[styles.miniTime, { color: colors.goldText }]}>
                      {selectedDay.timings[pk]}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Upcoming Islamic Events (T-A gold highlight cards) */}
          <Text style={[styles.eventsHeading, { color: colors.text }]}>Muhim islomiy sanalar</Text>
          {upcomingEvents.map((ev, idx) => {
            const mName = HIJRI_MONTHS_UZ[(ev.hijriMonth - 1) % 12];
            const isNext = idx === 0;
            return (
              <View
                key={ev.id}
                style={[
                  styles.eventCard,
                  {
                    backgroundColor: isNext ? colors.goldSoft : colors.surface,
                    borderColor: isNext ? colors.gold : colors.border,
                  },
                ]}
              >
                <Text style={[styles.eventDate, { color: colors.goldText }]}>
                  {ev.hijriDay} {mName}
                </Text>
                <Text style={[styles.eventTitle, { color: colors.text }]}>{ev.title}</Text>
                <Text style={[styles.eventDesc, { color: colors.textMuted }]}>{ev.description}</Text>
              </View>
            );
          })}
        </ScrollView>
      ) : (
        <View style={styles.flex}>
          {/* Month Switcher Bar inside Oylik Jadval */}
          <View
            style={[
              styles.tableMonthBar,
              { backgroundColor: colors.surface, borderBottomColor: colors.border },
            ]}
          >
            <TouchableOpacity
              onPress={() => changeMonth(-1)}
              style={[styles.arrowBtn, { backgroundColor: colors.surfaceAlt }]}
            >
              <Ionicons name="chevron-back" size={18} color={colors.gold} />
            </TouchableOpacity>
            <View style={{ alignItems: 'center' }}>
              <Text style={[styles.tableMonthTitle, { color: colors.text }]}>
                {GREGORIAN_MONTHS_UZ[viewMonth - 1]} {viewYear}
              </Text>
              {hijriHero.title ? (
                <Text style={[styles.tableMonthHijri, { color: colors.goldText }]}>
                  {hijriHero.title}
                </Text>
              ) : null}
            </View>
            <TouchableOpacity
              onPress={() => changeMonth(1)}
              style={[styles.arrowBtn, { backgroundColor: colors.surfaceAlt }]}
            >
              <Ionicons name="chevron-forward" size={18} color={colors.gold} />
            </TouchableOpacity>
          </View>

          <View
            style={[
              styles.tableHeader,
              {
                backgroundColor: colors.surface,
                borderBottomColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.thDay, { color: colors.goldText }]}>Kun</Text>
            <Text style={[styles.thTime, { color: colors.textMuted }]}>Bom.</Text>
            <Text style={[styles.thTime, { color: colors.textMuted }]}>Quy.</Text>
            <Text style={[styles.thTime, { color: colors.textMuted }]}>Pesh.</Text>
            <Text style={[styles.thTime, { color: colors.textMuted }]}>Asr</Text>
            <Text style={[styles.thTime, { color: colors.textMuted }]}>Shom</Text>
            <Text style={[styles.thTime, { color: colors.textMuted }]}>Xuft.</Text>
          </View>
          {loading ? (
            <ActivityIndicator size="large" color={colors.gold} style={{ marginTop: 40 }} />
          ) : (
            <FlatList
              data={days}
              keyExtractor={(item) => item.dateKey}
              contentContainerStyle={{ paddingBottom: 112 + insets.bottom }}
              renderItem={({ item }) => {
                const isToday = item.dateKey === todayKey;
                const isFriday = item.weekdayIndex === 5;
                return (
                  <View
                    style={[
                      styles.tr,
                      {
                        backgroundColor: isToday ? colors.goldSoft : colors.bg,
                        borderBottomColor: colors.border,
                        borderLeftColor: isToday ? colors.gold : 'transparent',
                        borderLeftWidth: isToday ? 3 : 0,
                      },
                    ]}
                  >
                    <View style={styles.tdDay}>
                      <Text
                        style={[
                          styles.tDayNum,
                          {
                            color: isToday || isFriday ? colors.goldText : colors.text,
                            fontWeight: isToday || isFriday ? '800' : '600',
                          },
                        ]}
                      >
                        {item.gregorianDay}
                      </Text>
                      <Text style={[styles.tDaySub, { color: colors.textMuted }]}>
                        {WEEKDAYS_SHORT_UZ[item.weekdayIndex]} · {item.hijriDay}
                      </Text>
                    </View>
                    <Text style={[styles.tdTime, { color: colors.text }]}>{item.timings.Fajr}</Text>
                    <Text style={[styles.tdTime, { color: colors.textMuted }]}>{item.timings.Sunrise}</Text>
                    <Text style={[styles.tdTime, { color: colors.text }]}>{item.timings.Dhuhr}</Text>
                    <Text style={[styles.tdTime, { color: colors.text }]}>{item.timings.Asr}</Text>
                    <Text style={[styles.tdTime, { color: isToday ? colors.goldText : colors.text }]}>
                      {item.timings.Maghrib}
                    </Text>
                    <Text style={[styles.tdTime, { color: colors.text }]}>{item.timings.Isha}</Text>
                  </View>
                );
              }}
            />
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  topArea: {
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
  },
  headerRight: {
    flexDirection: 'row',
    gap: 8,
  },
  offlineChip: {
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  offlineText: {
    fontSize: 11,
    fontWeight: '700',
  },
  todayPill: {
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 11,
    paddingVertical: 4,
  },
  todayPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  segment: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    padding: 3,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 11,
    alignItems: 'center',
  },
  segText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  sacredWrap: {
    marginBottom: 10,
  },
  sacredCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 18,
    borderWidth: 1,
    padding: 13,
  },
  sacredEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  sacredTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    marginTop: 2,
  },
  sacredSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  sacredBadge: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    minWidth: 66,
  },
  sacredDays: {
    fontSize: 20,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    lineHeight: 22,
  },
  sacredDaysLbl: {
    fontSize: 9.5,
    fontWeight: '700',
    marginTop: 1,
  },
  moonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
  },
  hijriTitle: {
    fontSize: 16.5,
    fontWeight: '800',
  },
  gregSub: {
    fontSize: 12,
    marginTop: 2,
  },
  monthArrows: {
    flexDirection: 'row',
    gap: 6,
  },
  arrowBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 12,
    marginBottom: 12,
  },
  weekHeaderRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  weekLbl: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.2857%',
    alignItems: 'center',
    paddingVertical: 5,
  },
  dayCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNum: {
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  hijriTiny: {
    fontSize: 9.5,
    marginTop: 1,
  },
  selectedCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    marginBottom: 16,
  },
  selHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  selTitle: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  selHijri: {
    fontSize: 12,
    fontWeight: '700',
  },
  miniGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  miniCell: {
    width: '31%',
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 8,
    alignItems: 'center',
  },
  miniName: {
    fontSize: 11,
    fontWeight: '600',
  },
  miniTime: {
    fontSize: 14.5,
    fontWeight: '800',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  eventsHeading: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  eventCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
    marginBottom: 9,
  },
  eventDate: {
    fontSize: 12,
    fontWeight: '800',
  },
  eventTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 2,
  },
  eventDesc: {
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 3,
  },
  tableMonthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  tableMonthTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  tableMonthHijri: {
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 1,
  },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
  },
  thDay: { width: 58, fontSize: 11, fontWeight: '800', paddingLeft: 4 },
  thTime: { flex: 1, fontSize: 11, fontWeight: '700', textAlign: 'center' },
  tr: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tdDay: { width: 58, paddingLeft: 4 },
  tDayNum: { fontSize: 14 },
  tDaySub: { fontSize: 10, marginTop: 1 },
  tdTime: {
    flex: 1,
    fontSize: 12,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
    fontWeight: '600',
  },
});
