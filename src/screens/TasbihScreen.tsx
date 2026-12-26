import React, { useEffect, useRef, useState } from 'react';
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
import Svg, { Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { IslamicPatternHeader } from '../components/IslamicPatternHeader';
import { TASBIH_PRESETS } from '../data/tasbihPresets';
import { useApp } from '../context/AppContext';
import { formatDateKey } from '../services/prayerApi';
import { readJSON, STORAGE_KEYS, writeJSON } from '../services/storage';
import { getActiveSkyState } from '../theme/skyThemes';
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

export const TasbihScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { settings, updateSettings, todayTimes } = useApp();
  const skyTheme = getActiveSkyState(todayTimes).theme;

  const [presetId, setPresetId] = useState(TASBIH_PRESETS[0].id);
  const [count, setCount] = useState(0);
  const [target, setTarget] = useState(33);
  const [rounds, setRounds] = useState(0);
  const [dailyTotal, setDailyTotal] = useState(0);
  const [allTimeTotal, setAllTimeTotal] = useState(0);
  const [loaded, setLoaded] = useState(false);

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const rippleScale = useRef(new Animated.Value(0.85)).current;
  const rippleOpacity = useRef(new Animated.Value(0)).current;
  const ripple2Scale = useRef(new Animated.Value(0.85)).current;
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
        toValue: 0.93,
        duration: 55,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        useNativeDriver: true,
      }),
    ]).start();

    // Dual expanding ripple waves
    rippleScale.setValue(0.92);
    rippleOpacity.setValue(0.55);
    Animated.parallel([
      Animated.timing(rippleScale, {
        toValue: 1.38,
        duration: 580,
        useNativeDriver: true,
      }),
      Animated.timing(rippleOpacity, {
        toValue: 0,
        duration: 580,
        useNativeDriver: true,
      }),
    ]).start();

    ripple2Scale.setValue(0.95);
    ripple2Opacity.setValue(0.32);
    Animated.parallel([
      Animated.timing(ripple2Scale, {
        toValue: 1.56,
        duration: 720,
        useNativeDriver: true,
      }),
      Animated.timing(ripple2Opacity, {
        toValue: 0,
        duration: 720,
        useNativeDriver: true,
      }),
    ]).start();

    const nextCount = count + 1;
    setDailyTotal((d) => d + 1);
    setAllTimeTotal((a) => a + 1);

    if (target > 0 && nextCount >= target) {
      setCount(0);
      setRounds((r) => r + 1);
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

  // SVG progress circle math
  const ringSize = 236;
  const stroke = 14;
  const radius = (ringSize - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = target > 0 ? Math.min(1, count / target) : (count % 33) / 33;
  const dashOffset = circumference * (1 - progress);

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
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerTitle}>Elektron Tasbeh</Text>
            <Text style={styles.headerSub}>Zikr va salovotlar hisoblagichi</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={() => updateSettings({ tasbihHaptic: !settings.tasbihHaptic })}
              style={styles.iconCircle}
            >
              <Ionicons
                name={settings.tasbihHaptic ? 'phone-portrait' : 'phone-portrait-outline'}
                size={18}
                color={settings.tasbihHaptic ? '#FDE68A' : 'rgba(255,255,255,0.6)'}
              />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleReset} style={styles.iconCircle}>
              <Ionicons name="refresh" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </IslamicPatternHeader>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 112 + insets.bottom }]}>
        {/* Zikr Preset Horizontal List */}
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
                  styles.presetCard,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.gold : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.presetTitle,
                    { color: active ? '#FFFFFF' : colors.text },
                  ]}
                >
                  {p.title}
                </Text>
                <Text
                  style={[
                    styles.presetTarget,
                    { color: active ? '#FDE68A' : colors.textMuted },
                  ]}
                >
                  Maqsad: {p.defaultTarget}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Active Arabic & Meaning */}
        <View
          style={[
            styles.activeBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.arabicText, { color: colors.primary }]}>
            {activePreset.arabic}
          </Text>
          <Text style={[styles.zikrMeaning, { color: colors.textMuted }]}>
            {activePreset.meaning}
          </Text>
        </View>

        {/* Circular Interactive Counter with Ripple Waves */}
        <View style={styles.counterContainer}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.rippleRing,
              {
                width: ringSize,
                height: ringSize,
                borderRadius: ringSize / 2,
                borderColor: colors.gold,
                opacity: rippleOpacity,
                transform: [{ scale: rippleScale }],
              },
            ]}
          />
          <Animated.View
            pointerEvents="none"
            style={[
              styles.rippleRing,
              {
                width: ringSize,
                height: ringSize,
                borderRadius: ringSize / 2,
                borderColor: colors.primaryLight,
                opacity: ripple2Opacity,
                transform: [{ scale: ripple2Scale }],
              },
            ]}
          />
          <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <TouchableOpacity
              activeOpacity={0.92}
              onPress={handlePress}
              style={[
                styles.tapCircle,
                {
                  width: ringSize,
                  height: ringSize,
                  borderRadius: ringSize / 2,
                  backgroundColor: isDark ? '#0B2720' : '#FFFFFF',
                },
              ]}
            >
              <Svg width={ringSize} height={ringSize} style={StyleSheet.absoluteFill}>
                {/* Background Track */}
                <Circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  fill="none"
                  stroke={isDark ? '#1A4236' : '#E2EFE8'}
                  strokeWidth={stroke}
                />
                {/* Active Progress Arc */}
                <Circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  fill="none"
                  stroke={target > 0 ? colors.gold : colors.primaryLight}
                  strokeWidth={stroke}
                  strokeDasharray={`${circumference} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="round"
                  rotation={-90}
                  origin={`${ringSize / 2}, ${ringSize / 2}`}
                />
              </Svg>

              <Text style={[styles.countNumber, { color: colors.text }]}>{count}</Text>
              <Text style={[styles.countTargetLabel, { color: colors.goldText }]}>
                {target > 0 ? `/ ${target}` : 'Cheksiz'}
              </Text>
              <Text style={[styles.tapHint, { color: colors.textMuted }]}>Bosib sanang</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>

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
                    { color: active ? '#FFFFFF' : colors.text },
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View
            style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Text style={[styles.statNum, { color: colors.goldText }]}>{rounds}</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Aylanish</Text>
          </View>
          <View
            style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Text style={[styles.statNum, { color: colors.primaryLight }]}>{dailyTotal}</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Bugun</Text>
          </View>
          <View
            style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Text style={[styles.statNum, { color: colors.text }]}>{allTimeTotal}</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Jami</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerRow: {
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
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingBottom: 32,
  },
  presetsScroll: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
    gap: 8,
  },
  presetCard: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1.3,
    marginRight: 8,
  },
  presetTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  presetTarget: {
    fontSize: 11,
    marginTop: 2,
    fontWeight: '600',
  },
  activeBox: {
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  arabicText: {
    fontSize: 30,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 46,
  },
  zikrMeaning: {
    fontSize: 13.5,
    marginTop: 4,
    textAlign: 'center',
  },
  counterContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 22,
  },
  rippleRing: {
    position: 'absolute',
    borderWidth: 2.5,
  },
  tapCircle: {
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#064E3B',
    shadowOpacity: 0.16,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
  },
  countNumber: {
    fontSize: 64,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  countTargetLabel: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: -4,
  },
  tapHint: {
    fontSize: 12,
    marginTop: 10,
    fontWeight: '600',
  },
  targetRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  targetPill: {
    minWidth: 62,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1.2,
    alignItems: 'center',
  },
  targetPillText: {
    fontSize: 15,
    fontWeight: '800',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    marginTop: 18,
  },
  statCard: {
    flex: 1,
    borderRadius: 15,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  statNum: {
    fontSize: 22,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: '600',
  },
});
