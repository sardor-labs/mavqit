import React, { memo, useMemo } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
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
  /** Unwrapped native Animated.Value for compass dial rotation (-heading) */
  dialRotateAnim: Animated.Value;
  /** Unwrapped native Animated.Value for Qibla needle rotation (qiblaBearing - heading) */
  needleRotateAnim: Animated.Value;
  /** Whether heading is aligned with Qibla within tolerance */
  isAligned: boolean;
  size?: number;
}

const CX = 160;
const CY = 166;
const BEZEL_OUTER_R = 128;
const DIAL_R = 114;
const LAYER_BOX = 230;
const LAYER_C = LAYER_BOX / 2; // 115

const ROTATION_RANGE = {
  inputRange: [-360000, 360000],
  outputRange: ['-360000deg', '360000deg'],
};

const BaseBezelLayer = memo<{ isAligned: boolean; size: number }>(({ isAligned, size }) => (
  <Svg width={size} height={size} viewBox="0 0 320 320" style={StyleSheet.absoluteFill}>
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
    </Defs>

    {/* Ambient emerald/gold aura */}
    <Circle cx={CX} cy={CY} r={158} fill="url(#ambientHalo)" />

    {/* Outer ignition ring when aligned */}
    {isAligned && (
      <Circle
        cx={CX}
        cy={CY}
        r={BEZEL_OUTER_R + 9}
        fill="none"
        stroke="#34D399"
        strokeWidth={3.2}
        strokeOpacity={0.78}
      />
    )}

    {/* Top luminous Kaaba crest badge */}
    <G transform={`translate(${CX - 13}, 9)`}>
      {isAligned && <Circle cx={13} cy={12} r={20} fill="#34D399" fillOpacity={0.28} />}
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
    <Circle cx={CX} cy={CY} r={BEZEL_OUTER_R} fill="url(#goldBezel)" />
    <Circle
      cx={CX}
      cy={CY}
      r={BEZEL_OUTER_R - 2}
      fill="none"
      stroke={isAligned ? 'rgba(110,231,183,0.45)' : 'rgba(255,244,200,0.4)'}
      strokeWidth={1}
    />

    {/* Dark Astrolabe Dial Face */}
    <Circle
      cx={CX}
      cy={CY}
      r={DIAL_R}
      fill="url(#dialFace)"
      stroke="#2E2006"
      strokeWidth={2}
    />
  </Svg>
));

const DialRingLayer = memo<{ isAligned: boolean; dialBox: number }>(({ isAligned, dialBox }) => {
  const ticks = useMemo(() => {
    const out = [];
    for (let i = 0; i < 48; i++) {
      const deg = i * 7.5;
      const rad = ((deg - 90) * Math.PI) / 180;
      const isMajor = i % 4 === 0;
      const rIn = isMajor ? DIAL_R - 13 : DIAL_R - 6;
      const x1 = LAYER_C + Math.cos(rad) * (DIAL_R - 1);
      const y1 = LAYER_C + Math.sin(rad) * (DIAL_R - 1);
      const x2 = LAYER_C + Math.cos(rad) * rIn;
      const y2 = LAYER_C + Math.sin(rad) * rIn;
      out.push(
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
    return out;
  }, [isAligned]);

  return (
    <Svg width={dialBox} height={dialBox} viewBox={`0 0 ${LAYER_BOX} ${LAYER_BOX}`}>
      {/* Offset Samarkand astrolabe coordinate rings */}
      <Circle
        cx={LAYER_C - 11}
        cy={LAYER_C + 13}
        r={70}
        fill="none"
        stroke={isAligned ? 'rgba(52,211,153,0.22)' : 'rgba(229,185,76,0.22)'}
        strokeWidth={1}
      />
      <Circle
        cx={LAYER_C}
        cy={LAYER_C - 16}
        r={64}
        fill="none"
        stroke={isAligned ? 'rgba(52,211,153,0.22)' : 'rgba(229,185,76,0.22)'}
        strokeWidth={1}
      />
      <Circle
        cx={LAYER_C + 10}
        cy={LAYER_C + 11}
        r={56}
        fill="none"
        stroke={isAligned ? 'rgba(52,211,153,0.2)' : 'rgba(229,185,76,0.2)'}
        strokeWidth={1}
      />

      {/* 8-point Rub el Hizb engraved star */}
      <Rect
        x={LAYER_C - 44}
        y={LAYER_C - 44}
        width={88}
        height={88}
        fill="none"
        stroke={isAligned ? 'rgba(52,211,153,0.45)' : 'rgba(229,185,76,0.38)'}
        strokeWidth={1.1}
      />
      <Rect
        x={LAYER_C - 44}
        y={LAYER_C - 44}
        width={88}
        height={88}
        rotation={45}
        origin={`${LAYER_C}, ${LAYER_C}`}
        fill="none"
        stroke={isAligned ? 'rgba(52,211,153,0.45)' : 'rgba(229,185,76,0.38)'}
        strokeWidth={1.1}
      />

      {ticks}

      {/* Cardinal labels */}
      <SvgText
        x={LAYER_C}
        y={LAYER_C - 86}
        fill="#F87171"
        fontSize={16}
        fontWeight="800"
        textAnchor="middle"
      >
        N
      </SvgText>
      <SvgText
        x={LAYER_C + 89}
        y={LAYER_C + 5}
        fill={isAligned ? '#6EE7B7' : '#F5D576'}
        fontSize={15}
        fontWeight="800"
        textAnchor="middle"
      >
        E
      </SvgText>
      <SvgText
        x={LAYER_C}
        y={LAYER_C + 95}
        fill={isAligned ? '#6EE7B7' : '#F5D576'}
        fontSize={15}
        fontWeight="800"
        textAnchor="middle"
      >
        S
      </SvgText>
      <SvgText
        x={LAYER_C - 89}
        y={LAYER_C + 5}
        fill={isAligned ? '#6EE7B7' : '#F5D576'}
        fontSize={15}
        fontWeight="800"
        textAnchor="middle"
      >
        W
      </SvgText>
    </Svg>
  );
});

const StaticRoseLayer = memo<{ size: number }>(({ size }) => (
  <Svg
    pointerEvents="none"
    width={size}
    height={size}
    viewBox="0 0 320 320"
    style={StyleSheet.absoluteFill}
  >
    {[0, 90, 180, 270].map((a) => (
      <G key={a} rotation={a} origin={`${CX}, ${CY}`}>
        <Polygon
          points={`${CX},${CY - 62} ${CX - 14},${CY} ${CX},${CY}`}
          fill="rgba(245, 213, 118, 0.25)"
        />
        <Polygon
          points={`${CX},${CY - 62} ${CX + 14},${CY} ${CX},${CY}`}
          fill="rgba(130, 92, 20, 0.28)"
        />
      </G>
    ))}
  </Svg>
));

const NeedleLayer = memo<{ isAligned: boolean; dialBox: number }>(({ isAligned, dialBox }) => (
  <Svg width={dialBox} height={dialBox} viewBox={`0 0 ${LAYER_BOX} ${LAYER_BOX}`}>
    <Defs>
      <LinearGradient id="needleLeft" x1="0%" y1="0%" x2="100%" y2="100%">
        <Stop offset="0%" stopColor={isAligned ? '#D1FAE5' : '#FFF4C8'} />
        <Stop offset="100%" stopColor={isAligned ? '#34D399' : '#D4A238'} />
      </LinearGradient>
      <LinearGradient id="needleRight" x1="0%" y1="0%" x2="100%" y2="100%">
        <Stop offset="0%" stopColor={isAligned ? '#10B981' : '#B5811E'} />
        <Stop offset="100%" stopColor={isAligned ? '#065F46' : '#5B3E0A'} />
      </LinearGradient>
    </Defs>

    {/* Soft glow behind blade when locked */}
    {isAligned && (
      <Polygon
        points={`${LAYER_C},${LAYER_C - 102} ${LAYER_C - 17},${LAYER_C} ${LAYER_C},${LAYER_C + 72} ${LAYER_C + 17},${LAYER_C}`}
        fill="#34D399"
        fillOpacity={0.28}
      />
    )}

    {/* Forward Qibla Blade */}
    <Polygon
      points={`${LAYER_C},${LAYER_C - 96} ${LAYER_C - 13},${LAYER_C} ${LAYER_C},${LAYER_C - 6}`}
      fill="url(#needleLeft)"
    />
    <Polygon
      points={`${LAYER_C},${LAYER_C - 96} ${LAYER_C + 13},${LAYER_C} ${LAYER_C},${LAYER_C - 6}`}
      fill="url(#needleRight)"
    />

    {/* Tail Blade */}
    <Polygon
      points={`${LAYER_C},${LAYER_C + 68} ${LAYER_C - 9},${LAYER_C} ${LAYER_C},${LAYER_C + 6}`}
      fill="#3F3F46"
    />
    <Polygon
      points={`${LAYER_C},${LAYER_C + 68} ${LAYER_C + 9},${LAYER_C} ${LAYER_C},${LAYER_C + 6}`}
      fill="#18181B"
    />

    {/* Crescent accent near tip */}
    <Circle
      cx={LAYER_C}
      cy={LAYER_C - 76}
      r={5.2}
      fill={isAligned ? '#D1FAE5' : '#FDE68A'}
    />
    <Path
      d={`M ${LAYER_C + 2.2} ${LAYER_C - 79.8} A 4.2 4.2 0 1 1 ${LAYER_C + 2.2} ${LAYER_C - 72.2} A 3.4 3.4 0 1 0 ${LAYER_C + 2.2} ${LAYER_C - 79.8}`}
      fill="#0A0B0E"
    />
  </Svg>
));

const TopGlareLayer = memo<{ isAligned: boolean; size: number }>(({ isAligned, size }) => (
  <Svg
    pointerEvents="none"
    width={size}
    height={size}
    viewBox="0 0 320 320"
    style={StyleSheet.absoluteFill}
  >
    <Defs>
      <LinearGradient id="sapphireSheen" x1="0%" y1="0%" x2="80%" y2="75%">
        <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.16" />
        <Stop offset="34%" stopColor="#FFFFFF" stopOpacity="0.03" />
        <Stop offset="36%" stopColor="#FFFFFF" stopOpacity="0" />
        <Stop offset="100%" stopColor="#000000" stopOpacity="0.18" />
      </LinearGradient>

      <RadialGradient id="centerJewel" cx="35%" cy="35%" r="65%">
        <Stop offset="0%" stopColor="#FFF7D6" />
        <Stop offset="55%" stopColor={isAligned ? '#10B981' : '#C9962B'} />
        <Stop offset="100%" stopColor={isAligned ? '#064E3B' : '#4A320A'} />
      </RadialGradient>

      <ClipPath id="dialClip">
        <Circle cx={CX} cy={CY} r={DIAL_R} />
      </ClipPath>
    </Defs>

    {/* Sapphire Crystal Reflection Glare */}
    <Circle
      cx={CX}
      cy={CY}
      r={DIAL_R}
      fill="url(#sapphireSheen)"
      clipPath="url(#dialClip)"
    />

    {/* Center Metallic Jewel Pivot */}
    <Circle cx={CX} cy={CY} r={10} fill="url(#centerJewel)" stroke="#050507" strokeWidth={1.6} />
    <Circle cx={CX} cy={CY} r={3} fill={isAligned ? '#D1FAE5' : '#FFFBEB'} />
  </Svg>
));

/**
 * Modernized 1D · Usturlob Medalyon (Native 60fps Animated Layers):
 * Static brushed gold bezel & glass glare stay cached in GPU textures while
 * only the dial ring and Qibla sword needle rotate via native driver transforms.
 */
export const QiblaCompassSvg: React.FC<QiblaCompassSvgProps> = memo(
  ({ dialRotateAnim, needleRotateAnim, isAligned, size = 308 }) => {
    const k = size / 320;
    const dialBox = LAYER_BOX * k;
    const layerOffsetStyle = useMemo(
      () => ({
        position: 'absolute' as const,
        width: dialBox,
        height: dialBox,
        left: 45 * k,
        top: 51 * k,
      }),
      [dialBox, k]
    );

    const dialTransform = useMemo(
      () => ({
        transform: [{ rotate: dialRotateAnim.interpolate(ROTATION_RANGE) }],
      }),
      [dialRotateAnim]
    );

    const needleTransform = useMemo(
      () => ({
        transform: [{ rotate: needleRotateAnim.interpolate(ROTATION_RANGE) }],
      }),
      [needleRotateAnim]
    );

    return (
      <View style={[styles.wrap, { width: size, height: size }]}>
        <BaseBezelLayer isAligned={isAligned} size={size} />

        <Animated.View pointerEvents="none" style={[layerOffsetStyle, dialTransform]}>
          <DialRingLayer isAligned={isAligned} dialBox={dialBox} />
        </Animated.View>

        <StaticRoseLayer size={size} />

        <Animated.View pointerEvents="none" style={[layerOffsetStyle, needleTransform]}>
          <NeedleLayer isAligned={isAligned} dialBox={dialBox} />
        </Animated.View>

        <TopGlareLayer isAligned={isAligned} size={size} />
      </View>
    );
  }
);

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
