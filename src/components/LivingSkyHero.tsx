import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { ActiveSkyState } from '../theme/skyThemes';
import { NextPrayerInfo } from '../types';

interface LivingSkyHeroProps {
  insetTop: number;
  skyState: ActiveSkyState;
  cityName: string;
  hijriLabel: string;
  gregorianLabel: string;
  nextInfo: NextPrayerInfo | null;
  school: 1 | 0;
  methodShortName: string;
  isOffline: boolean;
  isDark: boolean;
  playingAzon: boolean;
  onPressCity: () => void;
  onPressAzon: () => void;
  onPressTheme: () => void;
  onPressSettings: () => void;
}

// Quadratic Bézier control points inside 360x126 viewport
const P0 = { x: 26, y: 100 };
const P1 = { x: 180, y: -10 };
const P2 = { x: 334, y: 100 };

function evalQuad(t: number) {
  const mt = 1 - t;
  return {
    x: mt * mt * P0.x + 2 * mt * t * P1.x + t * t * P2.x,
    y: mt * mt * P0.y + 2 * mt * t * P1.y + t * t * P2.y,
  };
}

function buildPartialArcPath(progress: number, steps = 28): string {
  const maxT = Math.max(0.03, Math.min(0.97, progress));
  const parts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * maxT;
    const pt = evalQuad(t);
    parts.push(`${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`);
  }
  return parts.join(' ');
}

const STARS = [
  { x: 42, y: 22, r: 1.5 },
  { x: 86, y: 40, r: 1.1 },
  { x: 122, y: 16, r: 1.6 },
  { x: 165, y: 30, r: 1.0 },
  { x: 205, y: 14, r: 1.5 },
  { x: 248, y: 34, r: 1.2 },
  { x: 292, y: 18, r: 1.6 },
  { x: 326, y: 44, r: 1.1 },
  { x: 64, y: 66, r: 1.0 },
  { x: 298, y: 68, r: 1.1 },
];

export const LivingSkyHero: React.FC<LivingSkyHeroProps> = ({
  insetTop,
  skyState,
  cityName,
  hijriLabel,
  gregorianLabel,
  nextInfo,
  school,
  methodShortName,
  isOffline,
  isDark,
  playingAzon,
  onPressCity,
  onPressAzon,
  onPressTheme,
  onPressSettings,
}) => {
  const { theme, celestialProgress, startLabel, endLabel } = skyState;
  const twinkle = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    if (!theme.showStars) return;
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(twinkle, {
          toValue: 1,
          duration: 2100,
          useNativeDriver: true,
        }),
        Animated.timing(twinkle, {
          toValue: 0.4,
          duration: 2100,
          useNativeDriver: true,
        }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [theme.showStars, twinkle]);

  const celestialPos = useMemo(() => evalQuad(celestialProgress), [celestialProgress]);
  const litArcPath = useMemo(
    () => buildPartialArcPath(celestialProgress),
    [celestialProgress]
  );

  const progressPct = nextInfo
    ? Math.max(4, Math.min(100, Math.round(nextInfo.progress * 100)))
    : 0;

  return (
    <LinearGradient
      colors={theme.gradient}
      start={{ x: 0.15, y: 0 }}
      end={{ x: 0.85, y: 1 }}
      style={[
        styles.hero,
        {
          paddingTop: insetTop + 10,
        },
      ]}
    >
      {/* Subtle twinkling star layer for Fajr / Maghrib / Isha */}
      {theme.showStars && (
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { opacity: twinkle }]}
        >
          <Svg width="100%" height={190} viewBox="0 0 360 150" preserveAspectRatio="xMidYMin slice">
            {STARS.map((s, idx) => (
              <Circle
                key={idx}
                cx={s.x}
                cy={s.y}
                r={s.r}
                fill={idx % 3 === 0 ? '#FEF3C7' : '#FFFFFF'}
                fillOpacity={0.85}
              />
            ))}
          </Svg>
        </Animated.View>
      )}

      {/* Minimalist Islamic Mosque Dome & Minaret Silhouette at hero bottom */}
      <View pointerEvents="none" style={styles.silhouetteWrap}>
        <Svg width="100%" height={78} viewBox="0 0 360 78" preserveAspectRatio="xMidYMax slice">
          <G fill="#000000" fillOpacity={0.14}>
            {/* Left minaret */}
            <Rect x={34} y={24} width={9} height={54} rx={1} />
            <Path d="M 33 24 L 38.5 10 L 44 24 Z" />
            {/* Right minaret */}
            <Rect x={317} y={24} width={9} height={54} rx={1} />
            <Path d="M 316 24 L 321.5 10 L 327 24 Z" />
            {/* Side small domes */}
            <Path d="M 88 78 Q 112 36 136 78 Z" />
            <Path d="M 224 78 Q 248 36 272 78 Z" />
            {/* Central grand dome */}
            <Path d="M 130 78 Q 180 6 230 78 Z" />
            <Line x1={180} y1={18} x2={180} y2={6} stroke="#000000" strokeOpacity={0.14} strokeWidth={2} />
            {/* Base roofline */}
            <Rect x={0} y={66} width={360} height={12} />
          </G>
        </Svg>
      </View>

      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onPressCity}
          style={styles.cityPill}
        >
          <Ionicons name="location" size={15} color={theme.accent} />
          <Text style={styles.cityText} numberOfLines={1}>
            {cityName}
          </Text>
          <Ionicons name="chevron-down" size={14} color="rgba(255,255,255,0.8)" />
        </TouchableOpacity>

        <View style={styles.actions}>
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={onPressAzon}
            style={[
              styles.iconBtn,
              playingAzon && { backgroundColor: '#DC2626', borderColor: '#FCA5A5' },
            ]}
          >
            <Ionicons
              name={playingAzon ? 'stop' : 'volume-high-outline'}
              size={18}
              color="#FFFFFF"
            />
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={onPressTheme}
            style={styles.iconBtn}
          >
            <Ionicons
              name={isDark ? 'sunny-outline' : 'moon-outline'}
              size={18}
              color="#FFFFFF"
            />
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={onPressSettings}
            style={styles.iconBtn}
          >
            <Ionicons name="settings-outline" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Sun / Moon Celestial Arc Canvas */}
      <View style={styles.arcWrap}>
        <Svg width="100%" height={118} viewBox="0 0 360 118">
          <Defs>
            <RadialGradient id="celestialGlow" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={theme.accent} stopOpacity="0.6" />
              <Stop offset="55%" stopColor={theme.accent} stopOpacity="0.18" />
              <Stop offset="100%" stopColor={theme.accent} stopOpacity="0" />
            </RadialGradient>
          </Defs>

          {/* Horizon baseline */}
          <Line
            x1={16}
            y1={100}
            x2={344}
            y2={100}
            stroke="#FFFFFF"
            strokeOpacity={0.2}
            strokeWidth={1}
          />

          {/* Full trajectory arc (dashed) */}
          <Path
            d={`M ${P0.x} ${P0.y} Q ${P1.x} ${P1.y} ${P2.x} ${P2.y}`}
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity={0.26}
            strokeWidth={1.6}
            strokeDasharray="4 6"
          />

          {/* Lit traversed arc */}
          <Path
            d={litArcPath}
            fill="none"
            stroke={theme.accent}
            strokeWidth={2.8}
            strokeLinecap="round"
          />

          {/* Endpoint horizon dots */}
          <Circle cx={P0.x} cy={P0.y} r={3.5} fill="#FFFFFF" fillOpacity={0.65} />
          <Circle cx={P2.x} cy={P2.y} r={3.5} fill="#FFFFFF" fillOpacity={0.65} />

          {/* Glowing Sun OR Crescent Moon at current celestial position */}
          <Circle
            cx={celestialPos.x}
            cy={celestialPos.y}
            r={24}
            fill="url(#celestialGlow)"
          />
          {theme.isDaytime ? (
            <G>
              <Circle
                cx={celestialPos.x}
                cy={celestialPos.y}
                r={10.5}
                fill={theme.accent}
                fillOpacity={0.35}
              />
              <Circle
                cx={celestialPos.x}
                cy={celestialPos.y}
                r={7.5}
                fill="#FFFFFF"
              />
            </G>
          ) : (
            <G>
              {/* Luminous Crescent Moon */}
              <Path
                d={`M ${celestialPos.x + 2} ${celestialPos.y - 9}
                    A 9.5 9.5 0 1 0 ${celestialPos.x + 8.5} ${celestialPos.y + 4.5}
                    A 7.4 7.4 0 1 1 ${celestialPos.x + 2} ${celestialPos.y - 9} Z`}
                fill="#FEF3C7"
              />
            </G>
          )}
        </Svg>

        {/* Horizon micro-labels */}
        <View style={styles.horizonLabels}>
          <Text style={styles.horizonText}>{startLabel}</Text>
          <Text style={styles.moodText}>{theme.labelUz}</Text>
          <Text style={styles.horizonText}>{endLabel}</Text>
        </View>
      </View>

      {/* Modern Giant Countdown Centerpiece */}
      <View style={styles.countdownBlock}>
        <View style={[styles.nextPill, { backgroundColor: theme.badgeBg }]}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: isOffline ? '#F59E0B' : '#34D399' },
            ]}
          />
          <Text style={[styles.nextPillText, { color: theme.accent }]}>
            {nextInfo
              ? `${nextInfo.isTomorrow ? 'ERTAGA' : 'KEYINGI NAMOZ'}  ·  ${nextInfo.nextName.toUpperCase()}`
              : 'YUKLANMOQDA...'}
          </Text>
        </View>

        <Text style={styles.giantTimer}>
          {nextInfo?.remainingFormatted ?? '--:--:--'}
        </Text>

        <View style={styles.metaRow}>
          <Text style={styles.metaStrong}>
            {nextInfo?.nextTime ? `Vaqti ${nextInfo.nextTime}` : '--:--'}
          </Text>
          <Text style={styles.metaSep}>•</Text>
          <Text style={styles.metaText}>{school === 1 ? 'Hanafiy' : 'Shafi‘iy'}</Text>
          <Text style={styles.metaSep}>•</Text>
          <Text style={styles.metaText} numberOfLines={1}>
            {isOffline ? 'Oflayn' : methodShortName}
          </Text>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${progressPct}%`, backgroundColor: theme.accent },
            ]}
          />
        </View>

        {/* Glass Date Footer */}
        <View style={styles.dateFooter}>
          <Text style={[styles.hijriDate, { color: theme.accent }]} numberOfLines={1}>
            {hijriLabel}
          </Text>
          <Text style={styles.gregorianDate} numberOfLines={1}>
            {gregorianLabel}
          </Text>
        </View>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  hero: {
    paddingHorizontal: 18,
    paddingBottom: 22,
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
    overflow: 'hidden',
  },
  silhouetteWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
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
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    maxWidth: '60%',
  },
  cityText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  arcWrap: {
    marginTop: 6,
  },
  horizonLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: -12,
    paddingHorizontal: 6,
  },
  horizonText: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 10.5,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  moodText: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  countdownBlock: {
    alignItems: 'center',
    marginTop: 12,
  },
  nextPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  nextPillText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  giantTimer: {
    color: '#FFFFFF',
    fontSize: 50,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginTop: 6,
    fontVariant: ['tabular-nums'],
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    textShadowColor: 'rgba(0,0,0,0.28)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 10,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 4,
    paddingHorizontal: 8,
  },
  metaStrong: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  metaSep: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 12,
  },
  metaText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12.5,
    fontWeight: '500',
    flexShrink: 1,
  },
  progressTrack: {
    width: '100%',
    height: 5,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 99,
    marginTop: 14,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 99,
  },
  dateFooter: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.2)',
    gap: 8,
  },
  hijriDate: {
    fontSize: 13,
    fontWeight: '700',
  },
  gregorianDate: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    fontWeight: '500',
  },
});
