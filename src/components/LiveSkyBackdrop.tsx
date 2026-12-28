import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { DayPrayerTimes } from '../types';

export type SkyPhase = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

function hhmmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10) || 0);
  return h * 60 + m;
}

/**
 * Determines the current natural sky phase from today's prayer schedule
 * (with sensible local-clock fallbacks while offline or loading).
 */
export function getSkyPhase(todayTimes: DayPrayerTimes | null, now: Date): SkyPhase {
  const curMin = now.getHours() * 60 + now.getMinutes();

  const fajr = todayTimes ? hhmmToMinutes(todayTimes.timings.Fajr) : 5 * 60 + 30;
  const sunrise = todayTimes ? hhmmToMinutes(todayTimes.timings.Sunrise) : 7 * 60;
  const asr = todayTimes ? hhmmToMinutes(todayTimes.timings.Asr) : 15 * 60 + 15;
  const maghrib = todayTimes ? hhmmToMinutes(todayTimes.timings.Maghrib) : 17 * 60 + 40;
  const isha = todayTimes ? hhmmToMinutes(todayTimes.timings.Isha) : 19 * 60;

  if (curMin >= fajr - 75 && curMin < sunrise + 15) return 'fajr';
  if (curMin >= sunrise + 15 && curMin < asr - 45) return 'dhuhr';
  if (curMin >= asr - 45 && curMin < maghrib - 30) return 'asr';
  if (curMin >= maghrib - 30 && curMin < isha) return 'maghrib';
  return 'isha';
}

interface SkyPalette {
  stops: Array<[string, string]>;
  bloomCx: number;
  bloomCy: number;
  bloomR: number;
  bloomColor: string;
  bloomOp: number;
  warmHalo?: string;
  cloudColor: string;
  cloudShade?: string;
  cloudOp: number;
  isCumulus: boolean;
  ridgeFar: string;
  ridgeMid: string;
  starOp: number;
  milky: boolean;
  topScrim: number;
}

const SKY_PALETTES: Record<SkyPhase, SkyPalette> = {
  fajr: {
    stops: [
      ['0%', '#060C1C'],
      ['32%', '#112442'],
      ['64%', '#234263'],
      ['86%', '#59626E'],
      ['100%', '#C49A74'],
    ],
    bloomCx: 215,
    bloomCy: 356,
    bloomR: 210,
    bloomColor: '#F2C18B',
    bloomOp: 0.44,
    cloudColor: '#D6B99B',
    cloudOp: 0.16,
    isCumulus: false,
    ridgeFar: '#161F2D',
    ridgeMid: '#0D121A',
    starOp: 0.85,
    milky: false,
    topScrim: 0.08,
  },
  dhuhr: {
    stops: [
      ['0%', '#12437E'],
      ['28%', '#256BB3'],
      ['56%', '#4994D6'],
      ['82%', '#7FC0E8'],
      ['100%', '#C2E2F5'],
    ],
    bloomCx: 248,
    bloomCy: 56,
    bloomR: 165,
    bloomColor: '#FFFDF2',
    bloomOp: 0.48,
    warmHalo: '#FDE68A',
    cloudColor: '#FFFFFF',
    cloudShade: '#C8E1F4',
    cloudOp: 0.85,
    isCumulus: true,
    ridgeFar: '#2E5377',
    ridgeMid: '#15283C',
    starOp: 0,
    milky: false,
    topScrim: 0.36,
  },
  asr: {
    stops: [
      ['0%', '#1B4573'],
      ['30%', '#346CA0'],
      ['58%', '#6592B8'],
      ['82%', '#B5BAAB'],
      ['100%', '#E8CFA0'],
    ],
    bloomCx: 74,
    bloomCy: 148,
    bloomR: 200,
    bloomColor: '#FFF6D6',
    bloomOp: 0.68,
    warmHalo: '#FCD34D',
    cloudColor: '#FFF7E8',
    cloudShade: '#D2C5B8',
    cloudOp: 0.74,
    isCumulus: true,
    ridgeFar: '#3A4A5C',
    ridgeMid: '#1A2029',
    starOp: 0,
    milky: false,
    topScrim: 0.32,
  },
  maghrib: {
    stops: [
      ['0%', '#0B0F23'],
      ['26%', '#221831'],
      ['54%', '#5C2D3C'],
      ['76%', '#A65236'],
      ['92%', '#D68A4A'],
      ['100%', '#E8B16D'],
    ],
    bloomCx: 122,
    bloomCy: 350,
    bloomR: 225,
    bloomColor: '#FFD08A',
    bloomOp: 0.56,
    cloudColor: '#E99B63',
    cloudOp: 0.22,
    isCumulus: false,
    ridgeFar: '#27171B',
    ridgeMid: '#130B0E',
    starOp: 0.28,
    milky: false,
    topScrim: 0.14,
  },
  isha: {
    stops: [
      ['0%', '#020308'],
      ['40%', '#060B1A'],
      ['76%', '#0D192E'],
      ['100%', '#16263F'],
    ],
    bloomCx: 294,
    bloomCy: 86,
    bloomR: 175,
    bloomColor: '#C7D8F5',
    bloomOp: 0.22,
    cloudColor: '#6D85A8',
    cloudOp: 0.08,
    isCumulus: false,
    ridgeFar: '#0B111C',
    ridgeMid: '#07090F',
    starOp: 1,
    milky: true,
    topScrim: 0,
  },
};

const STAR_FIELD: ReadonlyArray<readonly [number, number, number, number]> = [
  [34, 34, 1.2, 0.9], [72, 56, 0.9, 0.65], [118, 26, 1.4, 0.92], [162, 50, 0.8, 0.55],
  [212, 30, 1.1, 0.8], [266, 44, 0.95, 0.7], [308, 24, 1.5, 0.95], [346, 58, 0.85, 0.6],
  [50, 98, 0.75, 0.5], [96, 84, 1.05, 0.75], [146, 100, 0.7, 0.45], [242, 90, 0.85, 0.6],
  [292, 78, 1.15, 0.78], [352, 104, 0.95, 0.65], [22, 140, 0.75, 0.45], [336, 146, 0.9, 0.58],
  [62, 160, 0.7, 0.42], [188, 18, 0.85, 0.68], [132, 60, 0.65, 0.5], [278, 130, 0.75, 0.46],
  [318, 120, 0.7, 0.4], [88, 126, 0.8, 0.48], [230, 54, 0.75, 0.55], [46, 20, 0.95, 0.72],
  [256, 16, 1.05, 0.78], [16, 76, 0.95, 0.62], [366, 36, 1.05, 0.8], [198, 68, 0.65, 0.42],
];

interface LiveSkyBackdropProps {
  phase: SkyPhase;
  bottomColor: string;
  width: number;
  height: number;
}

export const LiveSkyBackdrop = memo<LiveSkyBackdropProps>(({ phase, bottomColor, width, height }) => {
  const st = SKY_PALETTES[phase];
  const svgW = Math.max(1, Math.ceil(width));
  const svgH = Math.max(1, Math.ceil(height));

  return (
    <View pointerEvents="none" style={styles.wrap}>
      <Svg
        width={svgW}
        height={svgH}
        viewBox="0 0 380 460"
        preserveAspectRatio="none"
      >
      <Defs>
        <LinearGradient id={`skyGrad-${phase}`} x1="0%" y1="0%" x2="0%" y2="100%">
          {st.stops.map(([offset, color]) => (
            <Stop key={offset} offset={offset} stopColor={color} />
          ))}
        </LinearGradient>
        <RadialGradient id={`skyBloom-${phase}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor={st.bloomColor} stopOpacity={st.bloomOp} />
          <Stop offset="45%" stopColor={st.bloomColor} stopOpacity={st.bloomOp * 0.35} />
          <Stop offset="100%" stopColor={st.bloomColor} stopOpacity={0} />
        </RadialGradient>
        {st.warmHalo && (
          <RadialGradient id={`sunHalo-${phase}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={st.warmHalo} stopOpacity={0.34} />
            <Stop offset="100%" stopColor={st.warmHalo} stopOpacity={0} />
          </RadialGradient>
        )}
        <LinearGradient id="skyTopScrim" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor="#051326" stopOpacity={st.topScrim} />
          <Stop offset="100%" stopColor="#051326" stopOpacity={0} />
        </LinearGradient>
        <LinearGradient id="skyBottomFade" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor={bottomColor} stopOpacity={0} />
          <Stop offset="68%" stopColor={bottomColor} stopOpacity={0.82} />
          <Stop offset="100%" stopColor={bottomColor} stopOpacity={1} />
        </LinearGradient>
      </Defs>

      {/* Multi-stop natural optical sky */}
      <Rect width={380} height={460} fill={`url(#skyGrad-${phase})`} />

      {/* Subtle dark top scrim so brand header stays crisp on bright skies */}
      {st.topScrim > 0 && <Rect width={380} height={116} fill="url(#skyTopScrim)" />}

      {/* Faint Milky Way dust band at night */}
      {st.milky && (
        <G opacity={0.14}>
          <Ellipse cx={195} cy={104} rx={220} ry={40} transform="rotate(-24 195 104)" fill="#93B4E8" />
          <Ellipse cx={170} cy={124} rx={165} ry={22} transform="rotate(-24 170 124)" fill="#E2E8F0" />
        </G>
      )}

      {/* Multi-depth starfield */}
      {st.starOp > 0 &&
        STAR_FIELD.map(([x, y, r, o], idx) => {
          const fade = Math.max(0.15, 1 - Math.max(0, (y - 110) / 150));
          return (
            <Circle
              key={idx}
              cx={x}
              cy={y}
              r={r}
              fill={idx % 5 === 0 ? '#FEF3C7' : '#FFFFFF'}
              fillOpacity={o * st.starOp * fade}
            />
          );
        })}

      {/* Sun / Moon / Horizon scatter glow */}
      {st.warmHalo && (
        <Circle
          cx={st.bloomCx}
          cy={st.bloomCy}
          r={st.bloomR + 48}
          fill={`url(#sunHalo-${phase})`}
        />
      )}
      <Circle cx={st.bloomCx} cy={st.bloomCy} r={st.bloomR} fill={`url(#skyBloom-${phase})`} />

      {/* Soft layered atmospheric clouds (no heavy SVG blur filters -> crisp 60fps!) */}
      {st.isCumulus ? (
        <G opacity={st.cloudOp}>
          {/* Left sunlit cumulus bank */}
          <Ellipse cx={80} cy={314} rx={96} ry={24} fill={st.cloudShade ?? '#C8E1F4'} fillOpacity={0.42} />
          <Ellipse cx={54} cy={302} rx={52} ry={20} fill={st.cloudColor} fillOpacity={0.46} />
          <Ellipse cx={102} cy={296} rx={48} ry={24} fill={st.cloudColor} fillOpacity={0.54} />
          <Ellipse cx={148} cy={306} rx={56} ry={16} fill={st.cloudColor} fillOpacity={0.36} />
          {/* Right sunlit cumulus bank */}
          <Ellipse cx={306} cy={294} rx={104} ry={26} fill={st.cloudShade ?? '#C8E1F4'} fillOpacity={0.4} />
          <Ellipse cx={274} cy={280} rx={50} ry={22} fill={st.cloudColor} fillOpacity={0.45} />
          <Ellipse cx={322} cy={272} rx={58} ry={26} fill={st.cloudColor} fillOpacity={0.52} />
          <Ellipse cx={360} cy={288} rx={44} ry={17} fill={st.cloudColor} fillOpacity={0.38} />
          {/* High cirrus wisps */}
          <Ellipse cx={126} cy={156} rx={98} ry={9} fill={st.cloudColor} fillOpacity={0.18} />
          <Ellipse cx={246} cy={196} rx={82} ry={8} fill={st.cloudColor} fillOpacity={0.14} />
        </G>
      ) : (
        <G opacity={st.cloudOp}>
          <Ellipse cx={96} cy={210} rx={104} ry={16} fill={st.cloudColor} fillOpacity={0.36} />
          <Ellipse cx={298} cy={228} rx={110} ry={18} fill={st.cloudColor} fillOpacity={0.34} />
          <Ellipse cx={188} cy={276} rx={195} ry={26} fill={st.cloudColor} fillOpacity={0.28} />
          <Ellipse cx={140} cy={316} rx={170} ry={24} fill={st.cloudColor} fillOpacity={0.24} />
        </G>
      )}

      {/* Distant aerial-perspective mountain ridge */}
      <Path
        d="M 0 364 Q 48 340 102 354 Q 158 326 218 350 Q 278 324 338 348 Q 362 340 380 350 L 380 460 L 0 460 Z"
        fill={st.ridgeFar}
        fillOpacity={0.78}
      />

      {/* Mid ridge + delicate Samarkand dome & slender minaret silhouette */}
      <Path
        d="M 0 380 Q 60 368 126 376 L 126 372 Q 126 356 140 352 Q 154 356 154 372 L 154 376 L 166 376 L 168 336 L 170 326 L 172 336 L 174 376 Q 248 366 318 378 Q 350 368 380 376 L 380 460 L 0 460 Z"
        fill={st.ridgeMid}
        fillOpacity={0.92}
      />

      {/* Seamless blend into HomeScreen background */}
      <Path d="M 0 392 Q 110 384 210 390 Q 305 384 380 391 L 380 460 L 0 460 Z" fill={bottomColor} />
      <Rect x={0} y={380} width={380} height={80} fill="url(#skyBottomFade)" />
      </Svg>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
});
