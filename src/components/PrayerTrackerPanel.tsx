import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import {
  GREGORIAN_MONTHS_UZ,
  NOTIFIABLE_PRAYERS,
  PRAYER_NAMES_UZ,
} from '../data/islamicDates';
import { formatDateKey } from '../services/prayerApi';
import {
  DayPrayerStatusMap,
  EMPTY_DAY_STATUS,
  EMPTY_QAZO,
  loadTrackerHistory,
  QazoCounts,
  readDayPrayerStatuses,
  readQazoCounts,
  TrackerHistoryDay,
  writeDayPrayerStatuses,
  writeQazoCounts,
} from '../services/prayerTracker';
import { useTheme } from '../theme/ThemeContext';
import { NotifiablePrayerKey } from '../types';

const SHORT_LABELS: Record<NotifiablePrayerKey, string> = {
  Fajr: 'Bom',
  Dhuhr: 'Pesh',
  Asr: 'Asr',
  Maghrib: 'Shom',
  Isha: 'Xuf',
};

const RING_RADIUS = 24;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS; // ~150.8

export const PrayerTrackerPanel: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { todayKey, checkinSyncVersion, notifyTrackerChanged } = useApp();

  const today = useMemo(() => {
    const [y, m, d] = todayKey.split('-').map(Number);
    return new Date(y, m - 1, d);
  }, [todayKey]);

  const [todayStatuses, setTodayStatuses] = useState<DayPrayerStatusMap>(EMPTY_DAY_STATUS);
  const [last7, setLast7] = useState<TrackerHistoryDay[]>([]);
  const [streak, setStreak] = useState(0);
  const [qazo, setQazo] = useState<QazoCounts>(EMPTY_QAZO);

  const loadAll = useCallback(async () => {
    const [dayMap, qazoCounts, history] = await Promise.all([
      readDayPrayerStatuses(todayKey),
      readQazoCounts(),
      loadTrackerHistory(today),
    ]);
    setTodayStatuses(dayMap);
    setQazo(qazoCounts);
    setLast7(history.last7);
    setStreak(history.streak);
  }, [today, todayKey]);

  useEffect(() => {
    void loadAll();
  }, [loadAll, checkinSyncVersion]);

  const handleToggleToday = useCallback(
    async (pk: NotifiablePrayerKey) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const prev = todayStatuses[pk];
      const nextStatus = prev === 'yes' ? null : 'yes';
      const nextMap: DayPrayerStatusMap = { ...todayStatuses, [pk]: nextStatus };
      setTodayStatuses(nextMap);
      await writeDayPrayerStatuses(todayKey, nextMap);

      // If resolving a previously missed ('no') prayer, decrement Qazo automatically
      if (prev === 'no' && nextStatus === 'yes' && qazo[pk] > 0) {
        const nextQazo: QazoCounts = { ...qazo, [pk]: Math.max(0, qazo[pk] - 1) };
        setQazo(nextQazo);
        await writeQazoCounts(nextQazo);
      }

      const history = await loadTrackerHistory(today);
      setLast7(history.last7);
      setStreak(history.streak);
      notifyTrackerChanged();
    },
    [todayStatuses, todayKey, qazo, today, notifyTrackerChanged]
  );

  const adjustQazo = useCallback(
    async (pk: NotifiablePrayerKey, delta: number) => {
      void Haptics.selectionAsync();
      const nextVal = Math.max(0, Math.min(99999, qazo[pk] + delta));
      const nextQazo: QazoCounts = { ...qazo, [pk]: nextVal };
      setQazo(nextQazo);
      await writeQazoCounts(nextQazo);
    },
    [qazo]
  );

  const handleBulkAdd = useCallback(
    (days: number, label: string) => {
      Alert.alert(
        `+${label} qazo qo‘shilsinmi?`,
        `Har bir farz namozga (Bomdod, Peshin, Asr, Shom, Xufton) +${days} tadan qo‘shiladi.`,
        [
          { text: 'Bekor qilish', style: 'cancel' },
          {
            text: 'Qo‘shish',
            onPress: () => {
              void (async () => {
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                const nextQazo: QazoCounts = {
                  Fajr: Math.min(99999, qazo.Fajr + days),
                  Dhuhr: Math.min(99999, qazo.Dhuhr + days),
                  Asr: Math.min(99999, qazo.Asr + days),
                  Maghrib: Math.min(99999, qazo.Maghrib + days),
                  Isha: Math.min(99999, qazo.Isha + days),
                };
                setQazo(nextQazo);
                await writeQazoCounts(nextQazo);
              })();
            },
          },
        ]
      );
    },
    [qazo]
  );

  const doneCount = NOTIFIABLE_PRAYERS.filter((pk) => todayStatuses[pk] === 'yes').length;
  const ringOffset = RING_CIRCUMFERENCE * (1 - doneCount / 5);

  const weeklyYesCount = useMemo(() => {
    let count = 0;
    for (const day of last7) {
      for (const pk of NOTIFIABLE_PRAYERS) {
        if (day.statuses[pk] === 'yes') count++;
      }
    }
    return count;
  }, [last7]);
  const weekPct = Math.round((weeklyYesCount / 35) * 100);

  const qazoTotal = NOTIFIABLE_PRAYERS.reduce((sum, pk) => sum + qazo[pk], 0);

  const cardBg = isDark ? '#0D0F15' : colors.surface;
  const subSurface = isDark ? '#141720' : colors.surfaceAlt;
  const faintBorder = isDark ? 'rgba(255,255,255,0.10)' : colors.border;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingBottom: 112 + insets.bottom },
      ]}
    >
      {/* Top Prototype Header */}
      <View style={styles.heroRow}>
        <View>
          <Text style={[styles.eyebrow, { color: colors.gold }]}>
            NAMOZ KUZATUVCHISI
          </Text>
          <Text style={[styles.heroTitle, { color: colors.text }]}>
            Bugun · {today.getDate()} {GREGORIAN_MONTHS_UZ[today.getMonth()]}
          </Text>
        </View>
        <View
          style={[
            styles.streakBadge,
            {
              backgroundColor: isDark ? '#1D1A12' : colors.goldSoft,
              borderColor: 'rgba(229, 185, 76, 0.55)',
            },
          ]}
        >
          <Text style={[styles.streakText, { color: colors.goldText }]}>
            🔥 {streak} kun
          </Text>
        </View>
      </View>

      {/* Card 1: Daily Progress Ring + 5 Clickable Prayers */}
      <View style={[styles.card, { backgroundColor: cardBg, borderColor: faintBorder }]}>
        <View style={styles.progressTop}>
          <View style={styles.ringRow}>
            <View style={styles.ringWrap}>
              <Svg width={58} height={58} viewBox="0 0 60 60" style={styles.ringSvg}>
                <Circle
                  cx={30}
                  cy={30}
                  r={RING_RADIUS}
                  fill="none"
                  stroke={isDark ? 'rgba(255,255,255,0.10)' : 'rgba(15,23,42,0.10)'}
                  strokeWidth={5}
                />
                <Circle
                  cx={30}
                  cy={30}
                  r={RING_RADIUS}
                  fill="none"
                  stroke="#E5B94C"
                  strokeWidth={5}
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={ringOffset}
                />
              </Svg>
            </View>
            <View>
              <Text style={[styles.bigCount, { color: colors.goldText }]}>
                {doneCount} / 5
              </Text>
              <Text style={[styles.countSub, { color: colors.textMuted }]}>
                {doneCount === 5
                  ? 'Bugun to‘liq! Barakalloh ✓'
                  : `${5 - doneCount} ta namoz qoldi`}
              </Text>
            </View>
          </View>
          <Text style={[styles.tapHint, { color: colors.textMuted }]}>
            Bosib{'\n'}belgilang
          </Text>
        </View>

        <View style={styles.prayerGrid}>
          {NOTIFIABLE_PRAYERS.map((pk) => {
            const st = todayStatuses[pk];
            const isYes = st === 'yes';
            const isNo = st === 'no';
            return (
              <TouchableOpacity
                key={pk}
                activeOpacity={0.78}
                onPress={() => void handleToggleToday(pk)}
                style={[
                  styles.prayerTile,
                  isYes
                    ? {
                        backgroundColor: '#065F46',
                        borderColor: '#E5B94C',
                      }
                    : isNo
                    ? {
                        backgroundColor: isDark ? '#29160A' : '#FEF3C7',
                        borderColor: '#F59E0B',
                      }
                    : {
                        backgroundColor: subSurface,
                        borderColor: faintBorder,
                      },
                ]}
              >
                <Text
                  style={[
                    styles.prayerTileLabel,
                    {
                      color: isYes
                        ? '#F5D780'
                        : isNo
                        ? '#F59E0B'
                        : colors.textMuted,
                    },
                  ]}
                >
                  {SHORT_LABELS[pk]}
                </Text>
                <Text
                  style={[
                    styles.prayerTileMark,
                    {
                      color: isYes
                        ? '#FFFFFF'
                        : isNo
                        ? '#F59E0B'
                        : colors.textMuted,
                    },
                  ]}
                >
                  {isYes ? '✓' : isNo ? '×' : '○'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Card 2: Oxirgi 7 kun Mini Heatmap */}
      <View style={[styles.card, { backgroundColor: cardBg, borderColor: faintBorder }]}>
        <View style={styles.cardHeaderRow}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Oxirgi 7 kun</Text>
          <Text style={styles.weekPct}>{weekPct}%</Text>
        </View>
        <View style={styles.heatmapRow}>
          {last7.map((day) => (
            <View
              key={day.dateKey}
              style={[
                styles.heatCol,
                day.isToday && {
                  backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : colors.goldSoft,
                  borderColor: 'rgba(229, 185, 76, 0.55)',
                  borderWidth: 1,
                },
              ]}
            >
              <View style={styles.heatBars}>
                {NOTIFIABLE_PRAYERS.map((pk) => {
                  const st = day.statuses[pk];
                  return (
                    <View
                      key={pk}
                      style={[
                        styles.heatBar,
                        {
                          backgroundColor:
                            st === 'yes'
                              ? '#E5B94C'
                              : st === 'no'
                              ? 'rgba(245, 158, 11, 0.45)'
                              : isDark
                              ? 'rgba(255,255,255,0.10)'
                              : 'rgba(15,23,42,0.10)',
                        },
                      ]}
                    />
                  );
                })}
              </View>
              <Text
                style={[
                  styles.heatLbl,
                  { color: day.isToday ? colors.goldText : colors.textMuted },
                ]}
              >
                {day.label}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* Card 3: Qazo Namozlar Counter */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: cardBg,
            borderColor: 'rgba(229, 185, 76, 0.35)',
          },
        ]}
      >
        <View style={styles.qazoHeader}>
          <View>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Qazo namozlar</Text>
            <Text style={[styles.qazoSub, { color: colors.textMuted }]}>
              O‘qiganingizni −1 bilan kamaytiring
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[styles.qazoTotalNum, { color: colors.goldText }]}>
              {qazoTotal}
            </Text>
            <Text style={[styles.qazoTotalLbl, { color: colors.textMuted }]}>jami</Text>
          </View>
        </View>

        <View style={styles.qazoList}>
          {NOTIFIABLE_PRAYERS.map((pk) => (
            <View
              key={pk}
              style={[
                styles.qazoRow,
                {
                  backgroundColor: subSurface,
                  borderColor: isDark ? 'rgba(255,255,255,0.06)' : colors.border,
                },
              ]}
            >
              <Text style={[styles.qazoName, { color: colors.text }]}>
                {PRAYER_NAMES_UZ[pk]}
              </Text>
              <View style={styles.qazoControls}>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => void adjustQazo(pk, -1)}
                  style={styles.qDecBtn}
                >
                  <Text style={styles.qDecText}>−</Text>
                </TouchableOpacity>
                <Text
                  style={[
                    styles.qCount,
                    { color: qazo[pk] > 0 ? colors.goldText : colors.textMuted },
                  ]}
                >
                  {qazo[pk]}
                </Text>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => void adjustQazo(pk, 1)}
                  style={[
                    styles.qIncBtn,
                    {
                      backgroundColor: isDark ? '#1D2130' : colors.surface,
                      borderColor: isDark ? 'rgba(255,255,255,0.16)' : colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.qIncText, { color: colors.text }]}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.bulkRow}>
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => handleBulkAdd(30, '1 oy (30 kun)')}
            style={[
              styles.bulkBtn,
              {
                backgroundColor: isDark ? '#161922' : colors.surfaceAlt,
                borderColor: faintBorder,
              },
            ]}
          >
            <Text style={[styles.bulkBtnText, { color: colors.text }]}>
              +1 oy (30 kun)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => handleBulkAdd(365, '1 yil (365 kun)')}
            style={[
              styles.bulkBtn,
              {
                backgroundColor: isDark ? '#161922' : colors.surfaceAlt,
                borderColor: faintBorder,
              },
            ]}
          >
            <Text style={[styles.bulkBtnText, { color: colors.text }]}>
              +1 yil (365 kun)
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 6,
    gap: 12,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  eyebrow: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  heroTitle: {
    fontSize: 19,
    fontWeight: '800',
    marginTop: 1,
  },
  streakBadge: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1,
  },
  streakText: {
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
  },
  progressTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  ringRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ringWrap: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringSvg: {
    transform: [{ rotate: '-90deg' }],
  },
  bigCount: {
    fontSize: 23,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    lineHeight: 26,
  },
  countSub: {
    fontSize: 12,
    marginTop: 2,
  },
  tapHint: {
    fontSize: 11,
    textAlign: 'right',
    lineHeight: 14,
  },
  prayerGrid: {
    flexDirection: 'row',
    gap: 6,
  },
  prayerTile: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prayerTileLabel: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  prayerTileMark: {
    fontSize: 14,
    fontWeight: '900',
    marginTop: 3,
    lineHeight: 16,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  cardTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  weekPct: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#34D399',
    fontVariant: ['tabular-nums'],
  },
  heatmapRow: {
    flexDirection: 'row',
    gap: 5,
  },
  heatCol: {
    flex: 1,
    padding: 4,
    borderRadius: 9,
    alignItems: 'center',
  },
  heatBars: {
    width: '100%',
    gap: 3,
  },
  heatBar: {
    width: '100%',
    height: 10,
    borderRadius: 3,
  },
  heatLbl: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 5,
  },
  qazoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 11,
  },
  qazoSub: {
    fontSize: 11,
    marginTop: 2,
  },
  qazoTotalNum: {
    fontSize: 19,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    lineHeight: 21,
  },
  qazoTotalLbl: {
    fontSize: 10,
    fontWeight: '600',
  },
  qazoList: {
    gap: 6,
  },
  qazoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  qazoName: {
    fontSize: 13,
    fontWeight: '700',
  },
  qazoControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qDecBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: 'rgba(6, 95, 70, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qDecText: {
    color: '#34D399',
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 18,
  },
  qCount: {
    minWidth: 34,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  qIncBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qIncText: {
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 18,
  },
  bulkRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  bulkBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  bulkBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
