import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  G,
  Line,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

interface QiblaCompassSvgProps {
  /** Current device magnetic heading in degrees [0, 360) */
  heading: number;
  /** Bearing from user to Kaaba in degrees [0, 360) */
  qiblaBearing: number;
  /** Whether heading is aligned with Qibla within tolerance */
  isAligned: boolean;
  size?: number;
}

/**
 * Modernized 1D · Usturlob Medalyon:
 * Brushed 3D metallic gold bezel, Samarkand astrolabe coordinate rings,
 * 8-point Rub el Hizb engraving, sapphire crystal reflection,
 * and radiant emerald glow ignition when aligned with Qibla.
 */
export const QiblaCompassSvg: React.FC<QiblaCompassSvgProps> = React.memo(({
  heading,
  qiblaBearing,
  isAligned,
  size = 304,
}) => {
  const cx = 160;
  const cy = 166;
  const bezelOuterR = 128;
  const dialR = 114;

  // Rotating compass rose tracks North relative to phone heading
  const dialRotation = -heading;
  // Relative needle rotation pointing to Qibla from phone top
  const qiblaNeedleRotation = qiblaBearing - heading;

  const ticks = [];
  for (let i = 0; i < 48; i++) {
    const deg = i * 7.5;
    const rad = ((deg - 90) * Math.PI) / 180;
    const isMajor = i % 4 === 0;
    const rIn = isMajor ? dialR - 13 : dialR - 6;
    const x1 = cx + Math.cos(rad) * (dialR - 1);
    const y1 = cy + Math.sin(rad) * (dialR - 1);
    const x2 = cx + Math.cos(rad) * rIn;
    const y2 = cy + Math.sin(rad) * rIn;
    ticks.push(
      <Line
        key={i}
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={
          isMajor
            ? isAligned
              ? '#6EE7B7'
              : '#F5D576'
            : isAligned
            ? 'rgba(52,211,153,0.4)'
            : 'rgba(229,185,76,0.34)'
        }
        strokeWidth={isMajor ? 2.1 : 1}
        strokeLinecap="round"
      />
    );
  }

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox="0 0 320 320">
        <Defs>
          <RadialGradient id="ambientHalo" cx="50%" cy="52%" r="50%">
            <Stop
              offset="0%"
              stopColor={isAligned ? '#34D399' : '#E5B94C'}
              stopOpacity={isAligned ? '0.62' : '0.26'}
            />
            <Stop
              offset="58%"
              stopColor={isAligned ? '#10B981' : '#B8861E'}
              stopOpacity={isAligned ? '0.26' : '0.1'}
            />
            <Stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </RadialGradient>

          <LinearGradient id="goldBezel" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#FFF5CC" />
            <Stop offset="22%" stopColor="#D4A238" />
            <Stop offset="48%" stopColor="#63450E" />
            <Stop offset="75%" stopColor="#F5D576" />
            <Stop offset="100%" stopColor="#8C6214" />
          </LinearGradient>

          <RadialGradient id="dialFace" cx="42%" cy="38%" r="62%">
            <Stop offset="0%" stopColor={isAligned ? '#0B2E24' : '#18140C'} />
            <Stop offset="65%" stopColor="#090806" />
            <Stop offset="100%" stopColor="#030304" />
          </RadialGradient>

          <LinearGradient id="sapphireSheen" x1="0%" y1="0%" x2="80%" y2="75%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.16" />
            <Stop offset="34%" stopColor="#FFFFFF" stopOpacity="0.03" />
            <Stop offset="36%" stopColor="#FFFFFF" stopOpacity="0" />
            <Stop offset="100%" stopColor="#000000" stopOpacity="0.18" />
          </LinearGradient>

          <LinearGradient id="needleLeft" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={isAligned ? '#D1FAE5' : '#FFF4C8'} />
            <Stop offset="100%" stopColor={isAligned ? '#34D399' : '#D4A238'} />
          </LinearGradient>
          <LinearGradient id="needleRight" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={isAligned ? '#10B981' : '#B5811E'} />
            <Stop offset="100%" stopColor={isAligned ? '#065F46' : '#5B3E0A'} />
          </LinearGradient>

          <RadialGradient id="centerJewel" cx="35%" cy="35%" r="65%">
            <Stop offset="0%" stopColor="#FFF7D6" />
            <Stop offset="55%" stopColor={isAligned ? '#10B981' : '#C9962B'} />
            <Stop offset="100%" stopColor={isAligned ? '#064E3B' : '#4A320A'} />
          </RadialGradient>

          <ClipPath id="dialClip">
            <Circle cx={cx} cy={cy} r={dialR} />
          </ClipPath>
        </Defs>

        {/* Ambient emerald/gold aura */}
        <Circle cx={cx} cy={cy} r={158} fill="url(#ambientHalo)" />

        {/* Outer ignition ring when aligned */}
        {isAligned && (
          <Circle
            cx={cx}
            cy={cy}
            r={bezelOuterR + 9}
            fill="none"
            stroke="#34D399"
            strokeWidth={3.2}
            strokeOpacity={0.78}
          />
        )}

        {/* Top luminous Kaaba crest badge */}
        <G transform={`translate(${cx - 13}, 9)`}>
          {isAligned && (
            <Circle cx={13} cy={12} r={20} fill="#34D399" fillOpacity={0.28} />
          )}
          <Rect
            x={0}
            y={0}
            width={26}
            height={23}
            rx={5}
            fill="#090A0D"
            stroke={isAligned ? '#6EE7B7' : '#F3D274'}
            strokeWidth={1.8}
          />
          <Rect
            x={1}
            y={6}
            width={24}
            height={3.6}
            fill={isAligned ? '#34D399' : '#E5B94C'}
          />
          <Rect
            x={10}
            y={14}
            width={6}
            height={8}
            rx={1}
            fill={isAligned ? '#34D399' : '#E5B94C'}
          />
        </G>

        {/* 3D Brushed Metallic Gold Outer Bezel */}
        <Circle cx={cx} cy={cy} r={bezelOuterR} fill="url(#goldBezel)" />
        <Circle
          cx={cx}
          cy={cy}
          r={bezelOuterR - 2}
          fill="none"
          stroke={isAligned ? 'rgba(110,231,183,0.45)' : 'rgba(255,244,200,0.4)'}
          strokeWidth={1}
        />

        {/* Dark Astrolabe Dial Face */}
        <Circle
          cx={cx}
          cy={cy}
          r={dialR}
          fill="url(#dialFace)"
          stroke="#2E2006"
          strokeWidth={2}
        />

        {/* Rotating Astrolabe Engraving & Cardinals */}
        <G rotation={dialRotation} origin={`${cx}, ${cy}`}>
          {/* Offset Samarkand astrolabe coordinate rings */}
          <Circle
            cx={cx - 11}
            cy={cy + 13}
            r={70}
            fill="none"
            stroke={isAligned ? 'rgba(52,211,153,0.22)' : 'rgba(229,185,76,0.22)'}
            strokeWidth={1}
          />
          <Circle
            cx={cx}
            cy={cy - 16}
            r={64}
            fill="none"
            stroke={isAligned ? 'rgba(52,211,153,0.22)' : 'rgba(229,185,76,0.22)'}
            strokeWidth={1}
          />
          <Circle
            cx={cx + 10}
            cy={cy + 11}
            r={56}
            fill="none"
            stroke={isAligned ? 'rgba(52,211,153,0.2)' : 'rgba(229,185,76,0.2)'}
            strokeWidth={1}
          />

          {/* 8-point Rub el Hizb engraved star */}
          <Rect
            x={cx - 44}
            y={cy - 44}
            width={88}
            height={88}
            fill="none"
            stroke={isAligned ? 'rgba(52,211,153,0.45)' : 'rgba(229,185,76,0.38)'}
            strokeWidth={1.1}
          />
          <Rect
            x={cx - 44}
            y={cy - 44}
            width={88}
            height={88}
            rotation={45}
            origin={`${cx}, ${cy}`}
            fill="none"
            stroke={isAligned ? 'rgba(52,211,153,0.45)' : 'rgba(229,185,76,0.38)'}
            strokeWidth={1.1}
          />

          {ticks}

          {/* Cardinal labels */}
          <SvgText
            x={cx}
            y={cy - 86}
            fill="#F87171"
            fontSize={16}
            fontWeight="800"
            textAnchor="middle"
          >
            N
          </SvgText>
          <SvgText
            x={cx + 89}
            y={cy + 5}
            fill={isAligned ? '#6EE7B7' : '#F5D576'}
            fontSize={15}
            fontWeight="800"
            textAnchor="middle"
          >
            E
          </SvgText>
          <SvgText
            x={cx}
            y={cy + 95}
            fill={isAligned ? '#6EE7B7' : '#F5D576'}
            fontSize={15}
            fontWeight="800"
            textAnchor="middle"
          >
            S
          </SvgText>
          <SvgText
            x={cx - 89}
            y={cy + 5}
            fill={isAligned ? '#6EE7B7' : '#F5D576'}
            fontSize={15}
            fontWeight="800"
            textAnchor="middle"
          >
            W
          </SvgText>
        </G>

        {/* Sculpted 4-point Compass Rose */}
        <G>
          {[0, 90, 180, 270].map((a) => (
            <G key={a} rotation={a} origin={`${cx}, ${cy}`}>
              <Polygon
                points={`${cx},${cy - 62} ${cx - 14},${cy} ${cx},${cy}`}
                fill="rgba(245, 213, 118, 0.25)"
              />
              <Polygon
                points={`${cx},${cy - 62} ${cx + 14},${cy} ${cx},${cy}`}
                fill="rgba(130, 92, 20, 0.28)"
              />
            </G>
          ))}
        </G>

        {/* Two-Tone 3D Beveled Qibla Sword Needle */}
        <G rotation={qiblaNeedleRotation} origin={`${cx}, ${cy}`}>
          {/* Soft glow behind blade when locked */}
          {isAligned && (
            <Polygon
              points={`${cx},${cy - 102} ${cx - 17},${cy} ${cx},${cy + 72} ${cx + 17},${cy}`}
              fill="#34D399"
              fillOpacity={0.28}
            />
          )}
          {/* Forward Qibla Blade */}
          <Polygon
            points={`${cx},${cy - 96} ${cx - 13},${cy} ${cx},${cy - 6}`}
            fill="url(#needleLeft)"
          />
          <Polygon
            points={`${cx},${cy - 96} ${cx + 13},${cy} ${cx},${cy - 6}`}
            fill="url(#needleRight)"
          />
          {/* Tail Blade */}
          <Polygon
            points={`${cx},${cy + 68} ${cx - 9},${cy} ${cx},${cy + 6}`}
            fill="#3F3F46"
          />
          <Polygon
            points={`${cx},${cy + 68} ${cx + 9},${cy} ${cx},${cy + 6}`}
            fill="#18181B"
          />
          {/* Crescent accent near tip */}
          <Circle cx={cx} cy={cy - 76} r={5.2} fill={isAligned ? '#D1FAE5' : '#FDE68A'} />
          <Path
            d={`M ${cx + 2.2} ${cy - 79.8} A 4.2 4.2 0 1 1 ${cx + 2.2} ${cy - 72.2} A 3.4 3.4 0 1 0 ${cx + 2.2} ${cy - 79.8}`}
            fill="#0A0B0E"
          />
        </G>

        {/* Sapphire Crystal Reflection Glare */}
        <Circle
          cx={cx}
          cy={cy}
          r={dialR}
          fill="url(#sapphireSheen)"
          clipPath="url(#dialClip)"
        />

        {/* Center Metallic Jewel Pivot */}
        <Circle cx={cx} cy={cy} r={10} fill="url(#centerJewel)" stroke="#050507" strokeWidth={1.6} />
        <Circle cx={cx} cy={cy} r={3} fill={isAligned ? '#D1FAE5' : '#FFFBEB'} />
      </Svg>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
