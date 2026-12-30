import React, { memo, useEffect, useMemo, useState } from 'react';
import {
  LayoutChangeEvent,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  LinearGradient as SvgLinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  FastingDayInfo,
  NOTIFIABLE_PRAYERS,
  PRAYER_NAMES_UZ,
} from '../data/islamicDates';
import { getNextPrayerInfo } from '../services/prayerApi';
import { useTheme } from '../theme/ThemeContext';
import { DayPrayerTimes, NextPrayerInfo, NotifiablePrayerKey } from '../types';
import { FastingDuaModal } from './FastingDuaModal';
import { getSkyPhase, LiveSkyBackdrop } from './LiveSkyBackdrop';

interface AstrolabeClockHeroProps {
  insetTop: number;
  cityName: string;
  hijriLabel: string;
  gregorianLabel: string;
  todayTimes: DayPrayerTimes | null;
  tomorrowTimes: DayPrayerTimes | null;
  nextInfo: NextPrayerInfo | null;
  now: Date;
  school: 1 | 0;
  isOffline: boolean;
  fastingInfo: FastingDayInfo | null;
  notificationsEnabled: boolean;
  onPressCity: () => void;
  onPressNotifications: () => void;
  onPressSettings: () => void;
}

const CX = 160;
const CY = 160;
const OUTER_R = 137;
const TICK_R = 132;
const ARC_R = 99;
const NODE_R = 99;
const HOUR_NUM_R = 148;

function hhmmToHours(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10) || 0);
  return h + m / 60;
}

/** 24h clock mapping: 12:00 Dhuhr sits at top (12 o'clock) or 24h midnight at top.
 *  Matching 2C-1 visual balance: place 24 (midnight) at top or 12:00 at bottom.
 *  Let's place 00/24 at top, clockwise 1..23. */
function hoursToAngleDeg(hours: number): number {
  return ((hours % 24) / 24) * 360;
}

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const normStart = ((startDeg % 360) + 360) % 360;
  const normEnd = ((endDeg % 360) + 360) % 360;
  let sweepDeg = normEnd - normStart;
  if (sweepDeg <= 0) sweepDeg += 360;
  const s = polar(cx, cy, r, normStart);
  const e = polar(cx, cy, r, normStart + sweepDeg);
  const large = sweepDeg > 180 ? 1 : 0;
  return `M ${s.x.toFixed(1)} ${s.y.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${e.x.toFixed(1)} ${e.y.toFixed(1)}`;
}

function subtractMinutes(hhmm: string, mins: number): string {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10) || 0);
  const total = ((h * 60 + m - mins) % 1440 + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

const SHORT_PRAYER_LABELS: Record<NotifiablePrayerKey, string> = {
  Fajr: 'Bom',
  Dhuhr: 'Pesh',
  Asr: 'Asr',
  Maghrib: 'Shom',
  Isha: 'Xuf',
};

interface AstrolabeDialSvgProps {
  todayTimes: DayPrayerTimes | null;
  nextKey: NotifiablePrayerKey | 'Sunrise' | null;
  isTomorrow: boolean;
  beaconHour: number;
}

const AstrolabeDialSvg = memo<AstrolabeDialSvgProps>(
  ({ todayTimes, nextKey, isTomorrow, beaconHour }) => {
    const nowAngle = hoursToAngleDeg(beaconHour);
    const beaconPos = polar(CX, CY, ARC_R, nowAngle);

    const isNight = useMemo(() => {
      if (!todayTimes) return beaconHour < 6 || beaconHour >= 18;
      const sr = hhmmToHours(todayTimes.timings.Sunrise);
      const mg = hhmmToHours(todayTimes.timings.Maghrib);
      return beaconHour < sr || beaconHour >= mg;
    }, [todayTimes, beaconHour]);

    // Precompute day (gold) & night/twilight (sapphire) arcs
    const { dayArc, nightArc, prayerNodes } = useMemo(() => {
      const fajrH = todayTimes ? hhmmToHours(todayTimes.timings.Fajr) : 6;
      const srH = todayTimes ? hhmmToHours(todayTimes.timings.Sunrise) : 7.5;
      const mgH = todayTimes ? hhmmToHours(todayTimes.timings.Maghrib) : 17.5;

      const dArc = arcPath(CX, CY, ARC_R, hoursToAngleDeg(srH), hoursToAngleDeg(mgH));
      const nArc = arcPath(CX, CY, ARC_R, hoursToAngleDeg(mgH), hoursToAngleDeg(srH));

      const nodes = NOTIFIABLE_PRAYERS.map((pk: NotifiablePrayerKey) => {
        const h = todayTimes ? hhmmToHours(todayTimes.timings[pk]) : fajrH;
        const deg = hoursToAngleDeg(h);
        const pos = polar(CX, CY, NODE_R, deg);
        const labelPos = polar(CX, CY, NODE_R + 13, deg);
        return {
          key: pk,
          pos,
          labelPos,
          deg,
          name: PRAYER_NAMES_UZ[pk],
          short: SHORT_PRAYER_LABELS[pk],
        };
      });

      return { dayArc: dArc, nightArc: nArc, prayerNodes: nodes };
    }, [todayTimes]);

    // 72 fine perimeter ticks + 24 hour ticks
    const ticks = useMemo(() => {
      const out = [];
      for (let i = 0; i < 72; i++) {
        const deg = i * 5;
        const isHour = i % 3 === 0;
        const isMajor = i % 9 === 0;
        const rIn = isMajor ? TICK_R - 9 : isHour ? TICK_R - 7 : TICK_R - 4;
        const p1 = polar(CX, CY, TICK_R, deg);
        const p2 = polar(CX, CY, rIn, deg);
        out.push(
          <Line
            key={i}
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke={isMajor ? '#FDE68A' : isHour ? 'rgba(229,185,76,0.58)' : 'rgba(229,185,76,0.22)'}
            strokeWidth={isMajor ? 1.8 : isHour ? 1.1 : 0.7}
          />
        );
      }
      return out;
    }, []);

    const hourLabels = useMemo(() => {
      const labels = [];
      for (let h = 0; h < 24; h += 2) {
        const display = h === 0 ? '24' : String(h);
        const p = polar(CX, CY, HOUR_NUM_R, hoursToAngleDeg(h));
        labels.push(
          <SvgText
            key={h}
            x={p.x}
            y={p.y + 3.5}
            fontSize={9.5}
            fontWeight={h % 6 === 0 ? '800' : '600'}
            fill={h % 6 === 0 ? '#FEF08A' : 'rgba(254, 240, 138, 0.86)'}
            textAnchor="middle"
          >
            {display}
          </SvgText>
        );
      }
      return labels;
    }, []);

    return (
      <Svg width={296} height={296} viewBox="0 0 320 320">
        <Defs>
          <RadialGradient id="usturlobGlow" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={isNight ? '#3B82F6' : '#E5B94C'} stopOpacity="0.16" />
            <Stop offset="65%" stopColor="#E5B94C" stopOpacity="0.06" />
            <Stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="dialBackdropScrim" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#040B17" stopOpacity="0.56" />
            <Stop offset="68%" stopColor="#040B17" stopOpacity="0.42" />
            <Stop offset="88%" stopColor="#040B17" stopOpacity="0.20" />
            <Stop offset="100%" stopColor="#040B17" stopOpacity="0" />
          </RadialGradient>
          <SvgLinearGradient id="goldBezelGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#FFF3C4" />
            <Stop offset="35%" stopColor="#D4A238" />
            <Stop offset="70%" stopColor="#6B4D12" />
            <Stop offset="100%" stopColor="#F5D576" />
          </SvgLinearGradient>
          <RadialGradient id="beaconGlow" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#FFFBEB" stopOpacity="1" />
            <Stop offset="35%" stopColor="#FDE68A" stopOpacity="0.7" />
            <Stop offset="100%" stopColor="#E5B94C" stopOpacity="0" />
          </RadialGradient>
        </Defs>

        {/* Soft outer ambient aura & contrast scrim for bright skies */}
        <Circle cx={CX} cy={CY} r={158} fill="url(#dialBackdropScrim)" />
        <Circle cx={CX} cy={CY} r={158} fill="url(#usturlobGlow)" />

        {/* Outer hairline metallic gold ring */}
        <Circle
          cx={CX}
          cy={CY}
          r={OUTER_R}
          fill="none"
          stroke="url(#goldBezelGrad)"
          strokeWidth={1.6}
          strokeOpacity={0.75}
        />
        <Circle
          cx={CX}
          cy={CY}
          r={TICK_R}
          fill="none"
          stroke="rgba(229,185,76,0.2)"
          strokeWidth={0.9}
        />

        {/* 72 precision ticks + 24h numerals */}
        {ticks}
        {hourLabels}

        {/* Subtle frosted astrolabe inner plate for high contrast across all skies */}
        <Circle
          cx={CX}
          cy={CY}
          r={ARC_R - 10}
          fill="rgba(7, 15, 28, 0.56)"
          stroke="rgba(229,185,76,0.22)"
          strokeWidth={1}
        />

        {/* Night sapphire twilight arc */}
        <Path
          d={nightArc}
          fill="none"
          stroke="#3B82F6"
          strokeOpacity={0.55}
          strokeWidth={5.5}
          strokeLinecap="round"
        />

        {/* Day molten-gold arc */}
        <Path
          d={dayArc}
          fill="none"
          stroke="#E5B94C"
          strokeOpacity={0.85}
          strokeWidth={5.5}
          strokeLinecap="round"
        />

        {/* 5 Prayer Diamond Nodes */}
        {prayerNodes.map((n) => {
          const isNextNode = nextKey === n.key && !isTomorrow;
          const s = isNextNode ? 6.8 : 4.6;
          const pts = `${n.pos.x},${n.pos.y - s} ${n.pos.x + s},${n.pos.y} ${n.pos.x},${n.pos.y + s} ${n.pos.x - s},${n.pos.y}`;
          return (
            <G key={n.key}>
              {isNextNode && (
                <Circle
                  cx={n.pos.x}
                  cy={n.pos.y}
                  r={12}
                  fill="#E5B94C"
                  fillOpacity={0.28}
                />
              )}
              <Polygon
                points={pts}
                fill={isNextNode ? '#FFF4C8' : '#E5B94C'}
                stroke="#050507"
                strokeWidth={1}
              />
              <SvgText
                x={n.labelPos.x}
                y={n.labelPos.y + 3}
                fontSize={8.5}
                fontWeight={isNextNode ? '800' : '700'}
                fill={isNextNode ? '#FFFFFF' : '#FDE68A'}
                textAnchor="middle"
              >
                {n.short}
              </SvgText>
            </G>
          );
        })}

        {/* Live orbital Sun / Moon beacon */}
        <Circle cx={beaconPos.x} cy={beaconPos.y} r={16} fill="url(#beaconGlow)" />
        <Circle
          cx={beaconPos.x}
          cy={beaconPos.y}
          r={5.2}
          fill={isNight ? '#BFDBFE' : '#FFFFFF'}
          stroke={isNight ? '#60A5FA' : '#FDE68A'}
          strokeWidth={1.5}
        />
      </Svg>
    );
  }
);

interface LiveCountdownCenterProps {
  todayTimes: DayPrayerTimes | null;
  tomorrowTimes: DayPrayerTimes | null;
  fallbackInfo: NextPrayerInfo | null;
  isOffline: boolean;
  cityName: string;
  onPressCity: () => void;
}

const LiveCountdownCenter: React.FC<LiveCountdownCenterProps> = ({
  todayTimes,
  tomorrowTimes,
  fallbackInfo,
  isOffline,
  cityName,
  onPressCity,
}) => {
  const [liveInfo, setLiveInfo] = useState<NextPrayerInfo | null>(fallbackInfo);

  useEffect(() => {
    const compute = () => {
      setLiveInfo(getNextPrayerInfo(todayTimes, tomorrowTimes, new Date()));
    };
    compute();
    const id = setInterval(compute, 1000);
    return () => clearInterval(id);
  }, [todayTimes, tomorrowTimes]);

  const info = liveInfo ?? fallbackInfo;

  return (
    <View pointerEvents="box-none" style={styles.dialCenter}>
      <View style={styles.statusMiniRow}>
        <View
          style={[
            styles.dot,
            { backgroundColor: isOffline ? '#F59E0B' : '#34D399' },
          ]}
        />
        <Text style={styles.nextTag}>
          {info
            ? `${info.isTomorrow ? 'ERTAGA · ' : ''}${info.nextName.toUpperCase()} · ${info.nextTime}`
            : 'YUKLANMOQDA'}
        </Text>
      </View>

      <Text style={styles.giantTimer}>
        {info?.remainingFormatted ?? '--:--:--'}
      </Text>

      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onPressCity}
        style={styles.cityPill}
      >
        <Ionicons name="location" size={12} color="#E5B94C" />
        <Text style={styles.cityText} numberOfLines={1}>
          {cityName}
        </Text>
        <Ionicons name="chevron-down" size={12} color="#A1A1AA" />
      </TouchableOpacity>
    </View>
  );
};

export const AstrolabeClockHero: React.FC<AstrolabeClockHeroProps> = ({
  insetTop,
  cityName,
  hijriLabel,
  gregorianLabel,
  todayTimes,
  tomorrowTimes,
  nextInfo,
  now,
  school,
  isOffline,
  fastingInfo,
  notificationsEnabled,
  onPressCity,
  onPressNotifications,
  onPressSettings,
}) => {
  const { colors, isDark } = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const [heroSize, setHeroSize] = useState(() => ({
    width: Math.ceil(windowWidth),
    height: 490,
  }));
  const [fastingModalVisible, setFastingModalVisible] = useState(false);
  // Quantized to minute so the heavy 72-tick SVG dial only re-renders ~once/min
  const beaconHour = now.getHours() + now.getMinutes() / 60;
  const skyPhase = useMemo(() => getSkyPhase(todayTimes, now), [todayTimes, beaconHour]);

  const handleHeroLayout = (e: LayoutChangeEvent) => {
    const nextW = Math.ceil(e.nativeEvent.layout.width);
    const nextH = Math.ceil(e.nativeEvent.layout.height);
    if (
      Math.abs(nextW - heroSize.width) >= 1 ||
      Math.abs(nextH - heroSize.height) >= 1
    ) {
      setHeroSize({ width: nextW, height: nextH });
    }
  };

  const saharlik = todayTimes ? subtractMinutes(todayTimes.timings.Fajr, 10) : '--:--';
  const iftorlik = todayTimes?.timings.Maghrib ?? '--:--';

  return (
    <View
      onLayout={handleHeroLayout}
      style={[
        styles.hero,
        {
          paddingTop: insetTop + 10,
          backgroundColor: isDark ? colors.bg : '#050507',
        },
      ]}
    >
      <LiveSkyBackdrop
        phase={skyPhase}
        bottomColor={isDark ? colors.bg : '#050507'}
        width={heroSize.width + 2}
        height={heroSize.height + 2}
      />
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.brandWrap}>
          <Ionicons name="compass" size={18} color="#E5B94C" />
          <Text style={styles.brandText}>Mavqit</Text>
        </View>
        <View style={styles.actions}>
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={onPressNotifications}
            style={[
              styles.iconBtn,
              notificationsEnabled && {
                backgroundColor: 'rgba(14, 20, 30, 0.72)',
                borderColor: 'rgba(229, 185, 76, 0.78)',
              },
            ]}
          >
            <Ionicons
              name={notificationsEnabled ? 'notifications' : 'notifications-outline'}
              size={17}
              color="#E5B94C"
            />
          </TouchableOpacity>
          <TouchableOpacity activeOpacity={0.78} onPress={onPressSettings} style={styles.iconBtn}>
            <Ionicons name="settings-outline" size={17} color="#E5B94C" />
          </TouchableOpacity>
        </View>
      </View>

      {/* 24-Hour Ulug'bek Usturlobi Clock Dial */}
      <View style={styles.dialContainer}>
        <AstrolabeDialSvg
          todayTimes={todayTimes}
          nextKey={nextInfo?.nextKey ?? null}
          isTomorrow={Boolean(nextInfo?.isTomorrow)}
          beaconHour={beaconHour}
        />

        {/* Isolated 1-second countdown overlay */}
        <LiveCountdownCenter
          todayTimes={todayTimes}
          tomorrowTimes={tomorrowTimes}
          fallbackInfo={nextInfo}
          isOffline={isOffline}
          cityName={cityName}
          onPressCity={onPressCity}
        />
      </View>

      {/* Bottom Smart Strip: Saharlik/Iftorlik ONLY on Ramadan & Sunnah fasting days */}
      {fastingInfo ? (
        <TouchableOpacity
          activeOpacity={0.82}
          onPress={() => {
            void Haptics.selectionAsync();
            setFastingModalVisible(true);
          }}
          style={styles.metaStrip}
        >
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Saharlik</Text>
            <Text style={styles.metaValue}>{saharlik}</Text>
          </View>
          <View style={styles.metaDivider} />
          <View style={[styles.metaItem, { flex: 1.65 }]}>
            <View style={styles.fastingPill}>
              <MaterialCommunityIcons
                name={fastingInfo.isRamadan ? 'moon-waning-crescent' : 'star-crescent'}
                size={11}
                color="#050507"
              />
              <Text style={styles.fastingPillText} numberOfLines={1}>
                {fastingInfo.label}
              </Text>
            </View>
            <Text style={[styles.hijriCenter, { marginTop: 3 }]} numberOfLines={1}>
              {hijriLabel}
            </Text>
            <Text style={styles.fastingDuaHint}>
              Saharlik / Iftorlik duolari ›
            </Text>
          </View>
          <View style={styles.metaDivider} />
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Iftorlik</Text>
            <Text style={styles.metaValue}>{iftorlik}</Text>
          </View>
        </TouchableOpacity>
      ) : (
        <View style={styles.metaStripPlain}>
          <Text style={styles.hijriCenterPlain} numberOfLines={1}>
            {hijriLabel}
          </Text>
          <Text style={styles.gregCenter} numberOfLines={1}>
            {gregorianLabel}
            {school === 1 ? ' · Hanafiy' : ' · Shafi‘iy'}
          </Text>
        </View>
      )}

      {fastingInfo && (
        <FastingDuaModal
          visible={fastingModalVisible}
          onClose={() => setFastingModalVisible(false)}
          fastingInfo={fastingInfo}
          saharlikTime={saharlik}
          iftorlikTime={iftorlik}
          fajrTime={todayTimes?.timings.Fajr ?? '05:30'}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  hero: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    overflow: 'hidden',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  brandText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  actions: {
    flexDirection: 'row',
    gap: 7,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(5, 10, 18, 0.56)',
    borderWidth: 1,
    borderColor: 'rgba(229, 185, 76, 0.52)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    marginBottom: 4,
  },
  dialCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    width: 176,
  },
  statusMiniRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 3,
  },
  dot: {
    width: 5.5,
    height: 5.5,
    borderRadius: 3,
  },
  nextTag: {
    color: '#F5D576',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  giantTimer: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    letterSpacing: 0.4,
  },
  cityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(229,185,76,0.28)',
    maxWidth: 146,
  },
  cityText: {
    color: '#F4F4F5',
    fontSize: 11.5,
    fontWeight: '700',
  },
  metaStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(229,185,76,0.2)',
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 10,
    marginTop: 6,
  },
  metaItem: {
    flex: 1,
    alignItems: 'center',
  },
  metaDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(229,185,76,0.2)',
  },
  metaLabel: {
    color: '#A1A1AA',
    fontSize: 10.5,
    fontWeight: '600',
  },
  metaValue: {
    color: '#FDE68A',
    fontSize: 14,
    fontWeight: '800',
    marginTop: 1,
    fontVariant: ['tabular-nums'],
  },
  hijriCenter: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '700',
  },
  hijriCenterPlain: {
    color: '#FDE68A',
    fontSize: 13.5,
    fontWeight: '700',
  },
  gregCenter: {
    color: '#A1A1AA',
    fontSize: 10.5,
    marginTop: 1,
  },
  metaStripPlain: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(229,185,76,0.2)',
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginTop: 6,
  },
  fastingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E5B94C',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 99,
  },
  fastingPillText: {
    color: '#050507',
    fontSize: 9.5,
    fontWeight: '800',
  },
  fastingDuaHint: {
    color: '#99F6E4',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
});
