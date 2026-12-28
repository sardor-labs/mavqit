import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Defs, Line, RadialGradient, Stop } from 'react-native-svg';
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

const BEAD_SPECS = [
  { x: 26, r: 12, cy: 56, op: 0.42 },
  { x: 64, r: 15, cy: 48, op: 0.62 },
  { x: 108, r: 19, cy: 42, op: 0.82 },
  { x: 160, r: 24, cy: 39, op: 1.0 },
  { x: 212, r: 19, cy: 42, op: 0.82 },
  { x: 256, r: 15, cy: 48, op: 0.62 },
  { x: 294, r: 12, cy: 56, op: 0.42 },
];

const RING_RADIUS = 36;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export const TasbihScreen: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const beadsSvgWidth = Math.min(340, Math.max(240, Math.floor(windowWidth - 64)));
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
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingPayloadRef = useRef<TasbihPersisted | null>(null);

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const beadSlide = useRef(new Animated.Value(0)).current;
  const wave1Scale = useRef(new Animated.Value(0.75)).current;
  const wave1Opacity = useRef(new Animated.Value(0)).current;
  const wave2Scale = useRef(new Animated.Value(0.6)).current;
  const wave2Opacity = useRef(new Animated.Value(0)).current;

  const showMilestone = (msg: string) => {
    setMilestoneMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    Animated.timing(toastOpacity, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    toastTimerRef.current = setTimeout(() => {
      Animated.timing(toastOpacity, { toValue: 0, duration: 300, useNativeDriver: true }).start(
        () => setMilestoneMsg(null)
      );
    }, 2200);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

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
    pendingPayloadRef.current = payload;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      if (pendingPayloadRef.current) {
        void writeJSON(STORAGE_KEYS.TASBIH_STATE, pendingPayloadRef.current);
        pendingPayloadRef.current = null;
      }
      saveTimerRef.current = null;
    }, 400);
  }, [loaded, presetId, count, target, rounds, dailyTotal, allTimeTotal]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      if (pendingPayloadRef.current) {
        void writeJSON(STORAGE_KEYS.TASBIH_STATE, pendingPayloadRef.current);
        pendingPayloadRef.current = null;
      }
    };
  }, []);

  const activePreset =
    TASBIH_PRESETS.find((p) => p.id === presetId) ?? TASBIH_PRESETS[0];

  const triggerCompletionWave = () => {
    wave1Scale.setValue(0.65);
    wave1Opacity.setValue(0.9);
    wave2Scale.setValue(0.5);
    wave2Opacity.setValue(0.75);
    Animated.parallel([
      Animated.timing(wave1Scale, { toValue: 1.9, duration: 900, useNativeDriver: true }),
      Animated.timing(wave1Opacity, { toValue: 0, duration: 900, useNativeDriver: true }),
      Animated.timing(wave2Scale, { toValue: 1.6, duration: 760, useNativeDriver: true }),
      Animated.timing(wave2Opacity, { toValue: 0, duration: 760, useNativeDriver: true }),
    ]).start();
  };

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.96, duration: 55, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 6, tension: 85, useNativeDriver: true }),
    ]).start();

    beadSlide.setValue(-14);
    Animated.spring(beadSlide, {
      toValue: 0,
      friction: 6,
      tension: 120,
      useNativeDriver: true,
    }).start();

    const nextCount = count + 1;
    setDailyTotal((d) => d + 1);
    setAllTimeTotal((a) => a + 1);

    if (target > 0 && nextCount >= target) {
      setCount(0);
      setRounds((r) => r + 1);
      triggerCompletionWave();
      showMilestone(`MashaAlloh! ${target} ta yakunlandi ✓`);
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
    void Haptics.selectionAsync();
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

  const progressRatio = useMemo(() => {
    if (target <= 0) return (count % 33) / 33;
    return Math.min(1, count / target);
  }, [count, target]);
  const dashOffset = RING_CIRCUMFERENCE * (1 - progressRatio);

  const glassBorder = isDark ? 'rgba(153, 246, 228, 0.22)' : 'rgba(6, 95, 70, 0.16)';
  const accentText = isDark ? '#99F6E4' : '#065F46';
  const activeChipBg = isDark ? 'rgba(52, 211, 153, 0.18)' : 'rgba(6, 95, 70, 0.12)';

  return (
    <LinearGradient
      colors={
        isDark
          ? ['#072427', '#041216', '#050507']
          : ['#ECF7F4', '#F4F8F7', '#FBF8F1']
      }
      locations={[0, 0.45, 1]}
      style={styles.root}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: embedded ? 4 : insets.top + 14,
            paddingBottom: (embedded ? 96 : 112) + insets.bottom,
          },
        ]}
      >
        {!embedded && (
          <View style={styles.topRow}>
            <Text style={[styles.title, { color: colors.text }]}>Tasbeh</Text>
            <View style={styles.topActions}>
              <TouchableOpacity
                onPress={() => updateSettings({ tasbihHaptic: !settings.tasbihHaptic })}
                style={[styles.iconCircle, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF', borderColor: glassBorder }]}
              >
                <Ionicons
                  name={settings.tasbihHaptic ? 'phone-portrait' : 'phone-portrait-outline'}
                  size={17}
                  color={settings.tasbihHaptic ? accentText : colors.textMuted}
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleReset}
                style={[styles.iconCircle, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF', borderColor: glassBorder }]}
              >
                <Ionicons name="refresh" size={17} color={colors.gold} />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Shisha Preset Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.presetsScroll, embedded && { paddingTop: 2 }]}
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
                    backgroundColor: active
                      ? activeChipBg
                      : isDark
                      ? 'rgba(255,255,255,0.05)'
                      : 'rgba(255,255,255,0.75)',
                    borderColor: active ? accentText : glassBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.presetText,
                    { color: active ? accentText : colors.textMuted },
                  ]}
                >
                  {p.title}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Arabic Calligraphy */}
        <View style={[styles.arabicBlock, embedded && { marginTop: 8 }]}>
          <Text
            style={[
              styles.arabicText,
              embedded && { fontSize: 28, lineHeight: 40 },
              { color: isDark ? '#FEF3C7' : '#064E3B' },
            ]}
          >
            {activePreset.arabic}
          </Text>
          <Text style={[styles.meaningText, { color: colors.textMuted }]} numberOfLines={2}>
            {activePreset.meaning}
          </Text>
        </View>

        {/* Main Interactive Shisha & Nur Tap Card */}
        <Animated.View style={[styles.cardOuter, { transform: [{ scale: scaleAnim }] }]}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.waveRing,
              {
                borderColor: '#34D399',
                opacity: wave1Opacity,
                transform: [{ scale: wave1Scale }],
              },
            ]}
          />
          <Animated.View
            pointerEvents="none"
            style={[
              styles.waveRing,
              {
                borderColor: '#F5D780',
                opacity: wave2Opacity,
                transform: [{ scale: wave2Scale }],
              },
            ]}
          />

          <TouchableOpacity
            activeOpacity={0.92}
            onPress={handlePress}
            style={styles.tapTouch}
          >
            <LinearGradient
              colors={
                isDark
                  ? ['rgba(16, 40, 44, 0.72)', 'rgba(8, 20, 24, 0.80)']
                  : ['rgba(255, 255, 255, 0.88)', 'rgba(236, 247, 244, 0.85)']
              }
              style={[styles.glassCard, { borderColor: glassBorder }]}
            >
              {/* Top specular glass highlight */}
              <View
                style={[
                  styles.specularLine,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255, 255, 255, 0.22)'
                      : 'rgba(255, 255, 255, 0.95)',
                  },
                ]}
              />

              <Text style={[styles.tapEyebrow, { color: accentText }]}>
                BOSIB SANANG
              </Text>

              {/* Curved Frosted Glass Beads String */}
              <Animated.View
                style={[
                  styles.beadsWrap,
                  { transform: [{ translateX: beadSlide }] },
                ]}
              >
                <Svg width={beadsSvgWidth} height={86} viewBox="0 0 320 86">
                  <Defs>
                    <RadialGradient id="glassBead" cx="32%" cy="28%" r="70%">
                      <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.92} />
                      <Stop offset="34%" stopColor="#6EE7B7" stopOpacity={0.56} />
                      <Stop offset="72%" stopColor="#0F766E" stopOpacity={0.48} />
                      <Stop offset="100%" stopColor="#F5D780" stopOpacity={0.68} />
                    </RadialGradient>
                    <RadialGradient id="goldHeroBead" cx="32%" cy="28%" r="70%">
                      <Stop offset="0%" stopColor="#FFFBEB" stopOpacity={1} />
                      <Stop offset="38%" stopColor="#FDE68A" stopOpacity={0.86} />
                      <Stop offset="76%" stopColor="#C9962B" stopOpacity={0.82} />
                      <Stop offset="100%" stopColor="#78520C" stopOpacity={0.82} />
                    </RadialGradient>
                    <RadialGradient id="heroHalo" cx="50%" cy="50%" r="50%">
                      <Stop offset="0%" stopColor="#F5D780" stopOpacity={0.42} />
                      <Stop offset="100%" stopColor="#F5D780" stopOpacity={0} />
                    </RadialGradient>
                  </Defs>

                  {/* Silk cord */}
                  <Line
                    x1={10}
                    y1={58}
                    x2={310}
                    y2={58}
                    stroke={isDark ? 'rgba(153,246,228,0.26)' : 'rgba(6,95,70,0.18)'}
                    strokeWidth={2}
                  />

                  {BEAD_SPECS.map((b, i) => {
                    const isCenter = i === 3;
                    const beadIdx = count + (i - 3);
                    const isDim = beadIdx < 0;
                    return (
                      <React.Fragment key={i}>
                        {isCenter && (
                          <Circle cx={b.x} cy={b.cy} r={38} fill="url(#heroHalo)" />
                        )}
                        <Circle
                          cx={b.x}
                          cy={b.cy}
                          r={b.r}
                          fill={isCenter ? 'url(#goldHeroBead)' : 'url(#glassBead)'}
                          stroke={isCenter ? '#FEF3C7' : 'rgba(236,254,255,0.75)'}
                          strokeWidth={isCenter ? 1.6 : 1}
                          fillOpacity={isDim ? 0.22 : b.op}
                          strokeOpacity={isDim ? 0.16 : b.op}
                        />
                      </React.Fragment>
                    );
                  })}
                </Svg>
              </Animated.View>

              {/* Progress Ring + Big Counter */}
              <View style={styles.counterRow}>
                <View style={styles.ringWrap}>
                  <Svg width={92} height={92} viewBox="0 0 92 92" style={styles.ringSvg}>
                    <Circle
                      cx={46}
                      cy={46}
                      r={RING_RADIUS}
                      fill="none"
                      stroke={isDark ? 'rgba(255,255,255,0.12)' : 'rgba(6,95,70,0.12)'}
                      strokeWidth={6}
                    />
                    <Circle
                      cx={46}
                      cy={46}
                      r={RING_RADIUS}
                      fill="none"
                      stroke={count === 0 && rounds > 0 ? '#F5D780' : '#34D399'}
                      strokeWidth={6}
                      strokeLinecap="round"
                      strokeDasharray={RING_CIRCUMFERENCE}
                      strokeDashoffset={dashOffset}
                    />
                  </Svg>
                  <Text style={[styles.countNum, { color: colors.text }]}>{count}</Text>
                </View>

                <View style={styles.counterMeta}>
                  <Text style={[styles.metaLbl, { color: colors.textMuted }]}>Maqsad</Text>
                  <Text style={[styles.metaTarget, { color: colors.goldText }]}>
                    {target > 0 ? `/ ${target}` : '∞ Cheksiz'}
                  </Text>
                  <Text style={[styles.metaRounds, { color: accentText }]}>
                    {rounds} davr · Bugun: {dailyTotal}
                  </Text>
                </View>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>

        {/* Target Switcher + Quick Tools */}
        <View style={styles.targetRow}>
          {TARGET_OPTIONS.map((opt) => {
            const active = target === opt.value;
            return (
              <TouchableOpacity
                key={opt.value}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setTarget(opt.value);
                  setCount(0);
                }}
                style={[
                  styles.targetPill,
                  {
                    backgroundColor: active
                      ? activeChipBg
                      : isDark
                      ? 'rgba(255,255,255,0.05)'
                      : 'rgba(255,255,255,0.8)',
                    borderColor: active ? accentText : glassBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.targetPillText,
                    { color: active ? accentText : colors.textMuted },
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}

          {embedded && (
            <>
              <TouchableOpacity
                onPress={() => updateSettings({ tasbihHaptic: !settings.tasbihHaptic })}
                style={[
                  styles.iconCircleSmall,
                  {
                    backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#FFFFFF',
                    borderColor: glassBorder,
                  },
                ]}
              >
                <Ionicons
                  name={settings.tasbihHaptic ? 'phone-portrait' : 'phone-portrait-outline'}
                  size={15}
                  color={settings.tasbihHaptic ? accentText : colors.textMuted}
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleReset}
                style={[
                  styles.iconCircleSmall,
                  {
                    backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#FFFFFF',
                    borderColor: glassBorder,
                  },
                ]}
              >
                <Ionicons name="refresh" size={15} color={colors.gold} />
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Compact Glass Stats Strip */}
        <View
          style={[
            styles.statsStrip,
            {
              backgroundColor: isDark ? 'rgba(14, 30, 34, 0.56)' : 'rgba(255,255,255,0.82)',
              borderColor: glassBorder,
            },
          ]}
        >
          <View style={styles.statCol}>
            <Text style={[styles.statNum, { color: colors.goldText }]}>{rounds}</Text>
            <Text style={[styles.statLbl, { color: colors.textMuted }]}>Davr</Text>
          </View>
          <View style={[styles.statDiv, { backgroundColor: glassBorder }]} />
          <View style={styles.statCol}>
            <Text style={[styles.statNum, { color: accentText }]}>{dailyTotal}</Text>
            <Text style={[styles.statLbl, { color: colors.textMuted }]}>Bugun</Text>
          </View>
          <View style={[styles.statDiv, { backgroundColor: glassBorder }]} />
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
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  topRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  title: { fontSize: 22, fontWeight: '800' },
  topActions: { flexDirection: 'row', gap: 8 },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetsScroll: {
    paddingVertical: 6,
    gap: 8,
  },
  presetChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 99,
    borderWidth: 1,
    marginRight: 7,
  },
  presetText: { fontSize: 12.5, fontWeight: '700' },
  arabicBlock: {
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 14,
    paddingHorizontal: 12,
  },
  arabicText: {
    fontFamily: 'UthmanicHafs',
    fontWeight: 'normal',
    fontSize: 33,
    textAlign: 'center',
    lineHeight: 54,
    includeFontPadding: true,
  },
  meaningText: {
    fontSize: 12.5,
    marginTop: 3,
    textAlign: 'center',
  },
  cardOuter: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginBottom: 16,
  },
  waveRing: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 2,
  },
  tapTouch: {
    width: '100%',
  },
  glassCard: {
    width: '100%',
    borderRadius: 28,
    borderWidth: 1,
    paddingVertical: 20,
    paddingHorizontal: 16,
    alignItems: 'center',
    overflow: 'hidden',
  },
  specularLine: {
    position: 'absolute',
    top: 0,
    left: 28,
    right: 28,
    height: 1,
  },
  tapEyebrow: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.8,
    marginBottom: 8,
    opacity: 0.85,
  },
  beadsWrap: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 10,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    marginTop: 4,
  },
  ringWrap: {
    width: 92,
    height: 92,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  ringSvg: {
    transform: [{ rotate: '-90deg' }],
  },
  countNum: {
    position: 'absolute',
    fontSize: 29,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  counterMeta: {
    alignItems: 'flex-start',
  },
  metaLbl: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  metaTarget: {
    fontSize: 22,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    lineHeight: 26,
  },
  metaRounds: {
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  targetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  targetPill: {
    minWidth: 50,
    paddingVertical: 8,
    paddingHorizontal: 13,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  targetPillText: {
    fontSize: 13,
    fontWeight: '800',
  },
  iconCircleSmall: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsStrip: {
    width: '100%',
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
  statNum: {
    fontSize: 18,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  statLbl: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
  statDiv: {
    width: 1,
    height: 26,
  },
  milestoneToast: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#E5B94C',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 99,
    elevation: 10,
  },
  milestoneText: {
    color: '#050507',
    fontSize: 13,
    fontWeight: '800',
  },
});
