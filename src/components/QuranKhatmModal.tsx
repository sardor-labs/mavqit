import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { readJSON, STORAGE_KEYS, writeJSON } from '../services/storage';
import { useTheme } from '../theme/ThemeContext';

const JUZ_NAMES: readonly string[] = [
  'Fotiha – Baqara', 'Baqara', 'Baqara – Oli Imron', 'Oli Imron – Niso', 'Niso',
  'Niso – Moida', 'Moida – An’om', 'An’om – A’rof', 'A’rof – Anfol', 'Anfol – Tavba',
  'Tavba – Hud', 'Hud – Yusuf', 'Yusuf – Ibrohim', 'Hijr – Nahl', 'Isro – Kahf',
  'Kahf – Toha', 'Anbiyo – Haj', 'Mu’minun – Furqon', 'Furqon – Naml', 'Naml – Ankabut',
  'Ankabut – Ahzob', 'Ahzob – Yosin', 'Yosin – Zumar', 'Zumar – Fussilat', 'Fussilat – Josiya',
  'Ahqof – Zoriyot', 'Zoriyot – Hadid', 'Mujodala – Tahrim', 'Mulk – Mursalot', 'Naba – Nos',
];

const GOALS: readonly number[] = [15, 30, 60, 90];
const SHORT_MONTHS_UZ = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyn', 'Iyl', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'];
const RING_RADIUS = 32;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS; // ~201.06

interface KhatmState {
  goalDays: number;
  doneJuz: number[];
}

interface QuranKhatmModalProps {
  visible: boolean;
  onClose: () => void;
  onProgressChange?: (doneCount: number) => void;
}

export const QuranKhatmModal: React.FC<QuranKhatmModalProps> = ({
  visible,
  onClose,
  onProgressChange,
}) => {
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? StatusBar.currentHeight ?? 36 : 0
  );
  const { colors, isDark } = useTheme();

  const [goalDays, setGoalDays] = useState<number>(30);
  const [doneSet, setDoneSet] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!visible) return;
    readJSON<Partial<KhatmState> | null>(STORAGE_KEYS.QURAN_KHATM, null).then((saved) => {
      if (!saved) return;
      if (typeof saved.goalDays === 'number' && GOALS.includes(saved.goalDays)) {
        setGoalDays(saved.goalDays);
      }
      if (Array.isArray(saved.doneJuz)) {
        const clean = saved.doneJuz.filter(
          (n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 30
        );
        setDoneSet(new Set(clean));
      }
    });
  }, [visible]);

  const persist = useCallback(
    (nextGoal: number, nextDone: Set<number>) => {
      const sorted = Array.from(nextDone).sort((a, b) => a - b);
      void writeJSON<KhatmState>(STORAGE_KEYS.QURAN_KHATM, {
        goalDays: nextGoal,
        doneJuz: sorted,
      });
      onProgressChange?.(sorted.length);
    },
    [onProgressChange]
  );

  const handleSelectGoal = (g: number) => {
    void Haptics.selectionAsync();
    setGoalDays(g);
    persist(g, doneSet);
  };

  const handleToggleJuz = (juz: number) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDoneSet((prev) => {
      const next = new Set(prev);
      if (next.has(juz)) next.delete(juz);
      else next.add(juz);
      persist(goalDays, next);
      return next;
    });
  };

  const handleMarkToday = () => {
    if (doneSet.size === 30) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const empty = new Set<number>();
      setDoneSet(empty);
      persist(goalDays, empty);
      return;
    }
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setDoneSet((prev) => {
      const next = new Set(prev);
      for (let i = 1; i <= 30; i++) {
        if (!next.has(i)) {
          next.add(i);
          break;
        }
      }
      persist(goalDays, next);
      return next;
    });
  };

  const count = doneSet.size;
  const pct = Math.round((count / 30) * 100);
  const ringOffset = RING_CIRCUMFERENCE * (1 - count / 30);
  const remainingJuz = Math.max(0, 30 - count);
  const pagesPerDay = Math.ceil(604 / goalDays);
  const juzPerDay = (30 / goalDays).toFixed(goalDays === 30 ? 0 : 1);

  const finishLabel = useMemo(() => {
    if (remainingJuz === 0) return 'Xatm tugadi! 🎉';
    const daysLeft = Math.ceil((remainingJuz / 30) * goalDays);
    const fin = new Date();
    fin.setDate(fin.getDate() + daysLeft);
    return `${fin.getDate()} ${SHORT_MONTHS_UZ[fin.getMonth()] ?? ''}`;
  }, [remainingJuz, goalDays]);

  const nextJuz = useMemo(() => {
    for (let i = 1; i <= 30; i++) {
      if (!doneSet.has(i)) return i;
    }
    return 30;
  }, [doneSet]);

  const cardBg = isDark ? '#0D0F15' : colors.surface;
  const subSurface = isDark ? '#141720' : colors.surfaceAlt;
  const faintBorder = isDark ? 'rgba(255,255,255,0.10)' : colors.border;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.root,
          {
            backgroundColor: isDark ? '#050608' : colors.bg,
            paddingTop: topInset + 10,
            paddingBottom: Math.max(insets.bottom, 20),
          },
        ]}
      >
        {/* Header matching exact 1st prototype */}
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.eyebrow, { color: colors.gold }]}>
              QUR’ON · XATM REJASI
            </Text>
            <Text style={[styles.title, { color: colors.text }]}>Mening Xatmim</Text>
          </View>
          <View style={styles.headerRight}>
            <View style={styles.finishPill}>
              <Text style={styles.finishPillText}>{finishLabel}</Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[
                styles.closeBtn,
                { backgroundColor: subSurface, borderColor: faintBorder },
              ]}
            >
              <Ionicons name="close" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Goal Selector Pills */}
          <View style={styles.goalRow}>
            {GOALS.map((g) => {
              const active = g === goalDays;
              return (
                <TouchableOpacity
                  key={g}
                  activeOpacity={0.8}
                  onPress={() => handleSelectGoal(g)}
                  style={[
                    styles.goalPill,
                    {
                      backgroundColor: active
                        ? isDark
                          ? '#1D1A12'
                          : colors.goldSoft
                        : isDark
                        ? '#11131A'
                        : colors.surface,
                      borderColor: active ? '#E5B94C' : faintBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.goalPillText,
                      { color: active ? '#E5B94C' : colors.textMuted },
                    ]}
                  >
                    {g} kun
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Progress Ring + Bugungi Vird Card */}
          <View
            style={[
              styles.virdCard,
              {
                backgroundColor: cardBg,
                borderColor: 'rgba(229, 185, 76, 0.35)',
              },
            ]}
          >
            <View style={styles.ringBox}>
              <Svg width={80} height={80} viewBox="0 0 80 80" style={styles.ringSvg}>
                <Circle
                  cx={40}
                  cy={40}
                  r={RING_RADIUS}
                  fill="none"
                  stroke={isDark ? 'rgba(255,255,255,0.10)' : 'rgba(15,23,42,0.10)'}
                  strokeWidth={6}
                />
                <Circle
                  cx={40}
                  cy={40}
                  r={RING_RADIUS}
                  fill="none"
                  stroke="#E5B94C"
                  strokeWidth={6}
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={ringOffset}
                />
              </Svg>
              <View style={styles.ringOverlay}>
                <Text style={styles.ringPct}>{pct}%</Text>
                <Text style={[styles.ringFrac, { color: colors.textMuted }]}>
                  {count}/30
                </Text>
              </View>
            </View>

            <View style={styles.virdInfo}>
              <Text style={styles.virdLabel}>BUGUNGI VIRD</Text>
              <Text
                style={[styles.virdTitle, { color: colors.text }]}
                numberOfLines={2}
              >
                {remainingJuz === 0
                  ? 'Muborak bo‘lsin!'
                  : `${nextJuz}-juz · ${JUZ_NAMES[nextJuz - 1]}`}
              </Text>
              <Text style={[styles.virdSub, { color: colors.textMuted }]}>
                {remainingJuz === 0
                  ? '30 juz to‘liq o‘qildi'
                  : `Kuniga ~${pagesPerDay} bet (${juzPerDay} juz)`}
              </Text>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleMarkToday}
                style={styles.markBtn}
              >
                <Text style={styles.markBtnText}>
                  {remainingJuz === 0
                    ? 'Yangi xatm boshlash'
                    : `${nextJuz}-juzni belgilash ✓`}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Interactive 30-Juz Grid */}
          <View style={[styles.gridCard, { backgroundColor: cardBg, borderColor: faintBorder }]}>
            <View style={styles.gridHeader}>
              <Text style={[styles.gridTitle, { color: colors.text }]}>
                30 juz xaritasi
              </Text>
              <Text style={[styles.gridHint, { color: colors.textMuted }]}>
                Istalgan juzni bosing
              </Text>
            </View>

            <View style={styles.juzGrid}>
              {Array.from({ length: 30 }, (_, idx) => {
                const j = idx + 1;
                const isDone = doneSet.has(j);
                const isNext = !isDone && j === nextJuz && remainingJuz > 0;
                return (
                  <TouchableOpacity
                    key={j}
                    activeOpacity={0.78}
                    onPress={() => handleToggleJuz(j)}
                    style={[
                      styles.juzCell,
                      isDone
                        ? {
                            backgroundColor: '#065F46',
                            borderColor: '#E5B94C',
                          }
                        : isNext
                        ? {
                            backgroundColor: isDark ? '#201A0C' : colors.goldSoft,
                            borderColor: '#E5B94C',
                          }
                        : {
                            backgroundColor: subSurface,
                            borderColor: faintBorder,
                          },
                    ]}
                  >
                    <Text
                      style={[
                        styles.juzText,
                        {
                          color: isDone
                            ? '#F5D780'
                            : isNext
                            ? '#E5B94C'
                            : colors.textMuted,
                        },
                      ]}
                    >
                      {j}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  eyebrow: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  finishPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
    backgroundColor: '#0B231D',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.6)',
  },
  finishPillText: {
    color: '#34D399',
    fontSize: 11.5,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 14,
  },
  goalRow: {
    flexDirection: 'row',
    gap: 7,
  },
  goalPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  goalPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  virdCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  ringBox: {
    width: 80,
    height: 80,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringSvg: {
    transform: [{ rotate: '-90deg' }],
  },
  ringOverlay: {
    position: 'absolute',
    inset: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringPct: {
    fontSize: 16,
    fontWeight: '800',
    color: '#E5B94C',
    fontVariant: ['tabular-nums'],
    lineHeight: 18,
  },
  ringFrac: {
    fontSize: 10.5,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  virdInfo: {
    flex: 1,
  },
  virdLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#34D399',
    letterSpacing: 0.7,
  },
  virdTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    marginTop: 3,
  },
  virdSub: {
    fontSize: 12,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  markBtn: {
    marginTop: 10,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: '#065F46',
    borderWidth: 1,
    borderColor: '#E5B94C',
    alignItems: 'center',
  },
  markBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  gridCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
  },
  gridHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  gridTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  gridHint: {
    fontSize: 11,
  },
  juzGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: '2%',
    rowGap: 7,
  },
  juzCell: {
    width: '15%',
    height: 36,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  juzText: {
    fontSize: 12.5,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
});
