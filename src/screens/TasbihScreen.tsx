import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { TASBIH_PRESETS } from '../data/tasbihPresets';
import { useApp } from '../context/AppContext';
import { formatDateKey } from '../services/prayerApi';
import { readJSON, STORAGE_KEYS, writeJSON } from '../services/storage';
import { useTheme } from '../theme/ThemeContext';

interface TasbihPersisted {
  presetId: string;
  count: number;
  target: number; // 0 means infinity
  rounds: number;
  todayKey: string;
  dailyTotal: number;
  allTimeTotal: number;
}

const TARGET_OPTIONS = [
  { value: 33, label: '33' },
  { value: 99, label: '99' },
  { value: 100, label: '100' },
  { value: 0, label: '∞' },
];

const BEAD_COUNT = 33;
const RING_SIZE = 256;
const CENTER = RING_SIZE / 2;
const BEAD_RING_R = 104;

/**
 * 2C-3 · Golden Ripple Beaded Tasbih:
 * Pure AMOLED canvas with glowing Arabic calligraphy, 33 3D-shaded golden pearl beads
 * illuminating clockwise, concentric golden ripple waves, and tactile +1 button.
 */
export const TasbihScreen: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { settings, updateSettings } = useApp();

  const [presetId, setPresetId] = useState(TASBIH_PRESETS[0].id);
  const [count, setCount] = useState(0);
  const [target, setTarget] = useState(33);
  const [rounds, setRounds] = useState(0);
  const [dailyTotal, setDailyTotal] = useState(0);
  const [allTimeTotal, setAllTimeTotal] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [milestoneMsg, setMilestoneMsg] = useState<string | null>(null);
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showMilestone = (msg: string) => {
    setMilestoneMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    Animated.timing(toastOpacity, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    toastTimerRef.current = setTimeout(() => {
      Animated.timing(toastOpacity, { toValue: 0, duration: 300, useNativeDriver: true }).start(() => {
        setMilestoneMsg(null);
      });
    }, 2200);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const ripple1Scale = useRef(new Animated.Value(0.88)).current;
  const ripple1Opacity = useRef(new Animated.Value(0)).current;
  const ripple2Scale = useRef(new Animated.Value(0.92)).current;
  const ripple2Opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const today = formatDateKey(new Date());
    readJSON<TasbihPersisted | null>(STORAGE_KEYS.TASBIH_STATE, null).then((saved) => {
      if (saved) {
        setPresetId(saved.presetId || TASBIH_PRESETS[0].id);
        setCount(saved.count || 0);
        setTarget(saved.target ?? 33);
        setRounds(saved.rounds || 0);
        setDailyTotal(saved.todayKey === today ? saved.dailyTotal || 0 : 0);
        setAllTimeTotal(saved.allTimeTotal || 0);
      }
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const payload: TasbihPersisted = {
      presetId,
      count,
      target,
      rounds,
      todayKey: formatDateKey(new Date()),
      dailyTotal,
      allTimeTotal,
    };
    void writeJSON(STORAGE_KEYS.TASBIH_STATE, payload);
  }, [loaded, presetId, count, target, rounds, dailyTotal, allTimeTotal]);

  const activePreset =
    TASBIH_PRESETS.find((p) => p.id === presetId) ?? TASBIH_PRESETS[0];

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.94,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        useNativeDriver: true,
      }),
    ]).start();

    ripple1Scale.setValue(0.88);
    ripple1Opacity.setValue(0.65);
    Animated.parallel([
      Animated.timing(ripple1Scale, { toValue: 1.38, duration: 560, useNativeDriver: true }),
      Animated.timing(ripple1Opacity, { toValue: 0, duration: 560, useNativeDriver: true }),
    ]).start();

    ripple2Scale.setValue(0.92);
    ripple2Opacity.setValue(0.38);
    Animated.parallel([
      Animated.timing(ripple2Scale, { toValue: 1.58, duration: 720, useNativeDriver: true }),
      Animated.timing(ripple2Opacity, { toValue: 0, duration: 720, useNativeDriver: true }),
    ]).start();

    const nextCount = count + 1;
    setDailyTotal((d) => d + 1);
    setAllTimeTotal((a) => a + 1);

    if (target > 0 && nextCount >= target) {
      setCount(0);
      setRounds((r) => r + 1);
      showMilestone(`Mashaalloh! ${target} marta bajarildi ✓`);
      if (settings.tasbihHaptic) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } else {
      setCount(nextCount);
      if (settings.tasbihHaptic) {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    }
  };

  const handleSelectPreset = (id: string, defaultTarget: number) => {
    setPresetId(id);
    setCount(0);
    setRounds(0);
    setTarget(defaultTarget);
  };

  const handleReset = () => {
    if (count === 0 && rounds === 0) return;
    Alert.alert('Qayta boshlash', 'Joriy hisobni 0 ga tushirmoqchimisiz?', [
      { text: 'Bekor qilish', style: 'cancel' },
      {
        text: 'Tozalash',
        style: 'destructive',
        onPress: () => {
          setCount(0);
          setRounds(0);
        },
      },
    ]);
  };

  // Compute how many of the 33 golden pearl beads are lit
  const litBeads = useMemo(() => {
    if (target <= 0) {
      return count % BEAD_COUNT;
    }
    if (count === 0) return 0;
    return Math.min(BEAD_COUNT, Math.max(1, Math.round((count / target) * BEAD_COUNT)));
  }, [count, target]);

  const beadPositions = useMemo(() => {
    const arr = [];
    for (let i = 0; i < BEAD_COUNT; i++) {
      const deg = (i / BEAD_COUNT) * 360 - 90;
      const rad = (deg * Math.PI) / 180;
      arr.push({
        i,
        x: CENTER + Math.cos(rad) * BEAD_RING_R,
        y: CENTER + Math.sin(rad) * BEAD_RING_R,
      });
    }
    return arr;
  }, []);

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: embedded ? 6 : insets.top + 14,
            paddingBottom: 112 + insets.bottom,
          },
        ]}
      >
        {/* Minimal Luxury Header */}
        <View style={styles.topRow}>
          <Text style={[styles.title, { color: colors.text }]}>Tasbeh</Text>
          <View style={styles.topActions}>
            <TouchableOpacity
              onPress={() => updateSettings({ tasbihHaptic: !settings.tasbihHaptic })}
              style={[
                styles.iconCircle,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Ionicons
                name={settings.tasbihHaptic ? 'phone-portrait' : 'phone-portrait-outline'}
                size={17}
                color={settings.tasbihHaptic ? colors.gold : colors.textMuted}
              />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleReset}
              style={[
                styles.iconCircle,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Ionicons name="refresh" size={17} color={colors.gold} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Zikr Selector Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.presetsScroll}
        >
          {TASBIH_PRESETS.map((p) => {
            const active = p.id === activePreset.id;
            return (
              <TouchableOpacity
                key={p.id}
                onPress={() => handleSelectPreset(p.id, p.defaultTarget)}
                style={[
                  styles.presetChip,
                  {
                    backgroundColor: active ? colors.goldSoft : colors.surface,
                    borderColor: active ? colors.gold : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.presetText,
                    { color: active ? colors.goldText : colors.textMuted },
                  ]}
                >
                  {p.title}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Luminous Arabic Calligraphy */}
        <View style={styles.arabicBlock}>
          <Text style={[styles.arabicText, { color: colors.goldText }]}>
            {activePreset.arabic}
          </Text>
          <Text style={[styles.meaningText, { color: colors.textMuted }]}>
            {activePreset.meaning}
          </Text>
        </View>

        {/* 2C-3 Golden Pearl Beaded Ripple Ring */}
        <View style={styles.ringStage}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.rippleRing,
              {
                borderColor: colors.gold,
                opacity: ripple1Opacity,
                transform: [{ scale: ripple1Scale }],
              },
            ]}
          />
          <Animated.View
            pointerEvents="none"
            style={[
              styles.rippleRing,
              {
                borderColor: colors.goldText,
                opacity: ripple2Opacity,
                transform: [{ scale: ripple2Scale }],
              },
            ]}
          />

          <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <TouchableOpacity
              activeOpacity={0.94}
              onPress={handlePress}
              style={styles.tapTarget}
            >
              <Svg width={RING_SIZE} height={RING_SIZE} viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}>
                <Defs>
                  <RadialGradient id="tasbihCenterGlow" cx="50%" cy="50%" r="50%">
                    <Stop offset="0%" stopColor="#E5B94C" stopOpacity={isDark ? '0.32' : '0.18'} />
                    <Stop offset="55%" stopColor="#E5B94C" stopOpacity="0.08" />
                    <Stop offset="100%" stopColor="#000000" stopOpacity="0" />
                  </RadialGradient>
                  <RadialGradient id="pearlGold" cx="35%" cy="32%" r="65%">
                    <Stop offset="0%" stopColor="#FFFBEB" />
                    <Stop offset="45%" stopColor="#F5D576" />
                    <Stop offset="85%" stopColor="#B8861E" />
                    <Stop offset="100%" stopColor="#61420B" />
                  </RadialGradient>
                  <RadialGradient id="beadHalo" cx="50%" cy="50%" r="50%">
                    <Stop offset="0%" stopColor="#FDE68A" stopOpacity="0.5" />
                    <Stop offset="100%" stopColor="#E5B94C" stopOpacity="0" />
                  </RadialGradient>
                </Defs>

                {/* Ambient halo */}
                <Circle cx={CENTER} cy={CENTER} r={126} fill="url(#tasbihCenterGlow)" />

                {/* Concentric golden ripple hairlines */}
                <Circle
                  cx={CENTER}
                  cy={CENTER}
                  r={72}
                  fill="none"
                  stroke="#E5B94C"
                  strokeOpacity={0.45}
                  strokeWidth={1.6}
                />
                <Circle
                  cx={CENTER}
                  cy={CENTER}
                  r={82}
                  fill="none"
                  stroke="#E5B94C"
                  strokeOpacity={0.22}
                  strokeWidth={1}
                />
                <Circle
                  cx={CENTER}
                  cy={CENTER}
                  r={BEAD_RING_R}
                  fill="none"
                  stroke="rgba(229,185,76,0.18)"
                  strokeWidth={1.2}
                />

                {/* 33 Sculpted 3D Golden Pearl Beads */}
                {beadPositions.map(({ i, x, y }) => {
                  const isLit = i < litBeads;
                  const isHead = i === litBeads - 1;
                  return (
                    <React.Fragment key={i}>
                      {isLit && (
                        <Circle
                          cx={x}
                          cy={y}
                          r={isHead ? 13 : 9.5}
                          fill="url(#beadHalo)"
                        />
                      )}
                      <Circle
                        cx={x}
                        cy={y}
                        r={isLit ? (isHead ? 6.8 : 5.6) : 3.4}
                        fill={isLit ? 'url(#pearlGold)' : isDark ? 'rgba(229,185,76,0.16)' : 'rgba(166,120,30,0.22)'}
                      />
                    </React.Fragment>
                  );
                })}
              </Svg>

              {/* Center Big Gold Counter */}
              <View pointerEvents="none" style={styles.centerTextWrap}>
                <Text style={[styles.countNumber, { color: colors.goldText }]}>
                  {count}
                </Text>
                <Text style={[styles.targetCaption, { color: colors.textMuted }]}>
                  {target > 0 ? `${count} / ${target}` : 'Cheksiz'}
                </Text>
              </View>
            </TouchableOpacity>
          </Animated.View>
        </View>

        {/* Tactile +1 Button matching 2C-3 */}
        <TouchableOpacity
          activeOpacity={0.82}
          onPress={handlePress}
          style={[
            styles.plusBtn,
            {
              backgroundColor: colors.goldSoft,
              borderColor: colors.gold,
            },
          ]}
        >
          <Text style={[styles.plusBtnText, { color: colors.goldText }]}>+1</Text>
        </TouchableOpacity>

        {/* Target Switcher */}
        <View style={styles.targetRow}>
          {TARGET_OPTIONS.map((opt) => {
            const active = target === opt.value;
            return (
              <TouchableOpacity
                key={opt.value}
                onPress={() => {
                  setTarget(opt.value);
                  setCount(0);
                }}
                style={[
                  styles.targetPill,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.gold : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.targetPillText,
                    { color: active ? colors.primaryText : colors.textMuted },
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Stats Strip */}
        <View
          style={[
            styles.statsStrip,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.statCol}>
            <Text style={[styles.statNum, { color: colors.goldText }]}>{rounds}</Text>
            <Text style={[styles.statLbl, { color: colors.textMuted }]}>Aylanish</Text>
          </View>
          <View style={[styles.statDiv, { backgroundColor: colors.border }]} />
          <View style={styles.statCol}>
            <Text style={[styles.statNum, { color: colors.text }]}>{dailyTotal}</Text>
            <Text style={[styles.statLbl, { color: colors.textMuted }]}>Bugun</Text>
          </View>
          <View style={[styles.statDiv, { backgroundColor: colors.border }]} />
          <View style={styles.statCol}>
            <Text style={[styles.statNum, { color: colors.text }]}>{allTimeTotal}</Text>
            <Text style={[styles.statLbl, { color: colors.textMuted }]}>Jami</Text>
          </View>
        </View>
      </ScrollView>

      {milestoneMsg && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.milestoneToast,
            { opacity: toastOpacity, bottom: 92 + insets.bottom },
          ]}
        >
          <Ionicons name="checkmark-circle" size={17} color="#050507" />
          <Text style={styles.milestoneText}>{milestoneMsg}</Text>
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    alignItems: 'center',
  },
  topRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
  },
  topActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetsScroll: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 6,
    gap: 8,
  },
  presetChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 99,
    borderWidth: 1,
    marginRight: 8,
  },
  presetText: {
    fontSize: 13,
    fontWeight: '700',
  },
  arabicBlock: {
    alignItems: 'center',
    marginTop: 14,
    paddingHorizontal: 20,
  },
  arabicText: {
    fontSize: 34,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 50,
  },
  meaningText: {
    fontSize: 13,
    marginTop: 2,
    textAlign: 'center',
  },
  ringStage: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 14,
  },
  rippleRing: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    borderWidth: 1.5,
  },
  tapTarget: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerTextWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countNumber: {
    fontSize: 60,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  targetCaption: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: -2,
    fontVariant: ['tabular-nums'],
  },
  plusBtn: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 1.6,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  plusBtnText: {
    fontSize: 20,
    fontWeight: '800',
  },
  targetRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  targetPill: {
    minWidth: 56,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  targetPillText: {
    fontSize: 14,
    fontWeight: '800',
  },
  statsStrip: {
    width: '90%',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 12,
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
  },
  statDiv: {
    width: 1,
    height: 26,
  },
  statNum: {
    fontSize: 20,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  statLbl: {
    fontSize: 11.5,
    marginTop: 2,
    fontWeight: '600',
  },
  milestoneToast: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#34D399',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 99,
    elevation: 10,
    shadowColor: '#10B981',
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  milestoneText: {
    color: '#050507',
    fontSize: 13,
    fontWeight: '800',
  },
});
