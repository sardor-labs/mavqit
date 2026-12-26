import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';

interface QiblaCompassSvgProps {
  /** Current device magnetic heading in degrees [0, 360) */
  heading: number;
  /** Bearing from user to Kaaba in degrees [0, 360) */
  qiblaBearing: number;
  /** Whether heading is aligned with Qibla within tolerance */
  isAligned: boolean;
  size?: number;
}

export const QiblaCompassSvg: React.FC<QiblaCompassSvgProps> = ({
  heading,
  qiblaBearing,
  isAligned,
  size = 280,
}) => {
  const { colors, isDark } = useTheme();
  const cx = 150;
  const cy = 150;
  const outerR = 136;
  const tickOuterR = 126;
  const labelR = 96;

  // Dial rotates counter to phone heading so North stays pointing to magnetic north
  const dialRotation = -heading;
  // Relative angle of Kaaba inside the rotated dial is simply qiblaBearing
  const accentColor = isAligned ? '#10B981' : colors.gold;
  const dialBg = isDark ? '#0B241E' : '#FFFFFF';
  const ringBg = isDark ? '#12382E' : '#EDF4F0';

  const ticks = [];
  for (let i = 0; i < 360; i += 15) {
    const rad = ((i - 90) * Math.PI) / 180;
    const isMajor = i % 90 === 0;
    const isMid = i % 45 === 0 && !isMajor;
    const inner = isMajor ? tickOuterR - 14 : isMid ? tickOuterR - 10 : tickOuterR - 6;
    const x1 = cx + Math.cos(rad) * tickOuterR;
    const y1 = cy + Math.sin(rad) * tickOuterR;
    const x2 = cx + Math.cos(rad) * inner;
    const y2 = cy + Math.sin(rad) * inner;
    ticks.push(
      <Line
        key={i}
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={isMajor ? colors.gold : isDark ? '#3B6E60' : '#9EB6AC'}
        strokeWidth={isMajor ? 2.6 : isMid ? 1.8 : 1.1}
        strokeLinecap="round"
      />
    );
  }

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox="0 0 300 300">
        {/* Ambient concentric radar rings */}
        <Circle
          cx={cx}
          cy={cy}
          r={148}
          fill="none"
          stroke={isAligned ? '#10B981' : colors.gold}
          strokeWidth={isAligned ? 3 : 1}
          strokeOpacity={isAligned ? 0.48 : 0.22}
        />
        <Circle
          cx={cx}
          cy={cy}
          r={104}
          fill="none"
          stroke={isDark ? '#1E4C3F' : '#D4E6DC'}
          strokeWidth={1}
          strokeOpacity={0.75}
        />
        {/* Outer glowing alignment ring */}
        {isAligned && (
          <Circle
            cx={cx}
            cy={cy}
            r={142}
            fill="none"
            stroke="#34D399"
            strokeWidth={5}
            strokeOpacity={0.35}
          />
        )}

        {/* Base bezel */}
        <Circle
          cx={cx}
          cy={cy}
          r={outerR + 4}
          fill={ringBg}
          stroke={accentColor}
          strokeWidth={isAligned ? 3.5 : 2.2}
        />

        {/* Inner compass plate */}
        <Circle cx={cx} cy={cy} r={outerR - 6} fill={dialBg} />

        {/* Subtle geometric cross & circle */}
        <Circle
          cx={cx}
          cy={cy}
          r={68}
          fill="none"
          stroke={isDark ? '#1B4439' : '#E0ECE6'}
          strokeWidth={1}
          strokeDasharray="4 4"
        />
        <Line x1={cx} y1={52} x2={cx} y2={248} stroke={isDark ? '#173A31' : '#EAF2EE'} strokeWidth={1} />
        <Line x1={52} y1={cy} x2={248} y2={cy} stroke={isDark ? '#173A31' : '#EAF2EE'} strokeWidth={1} />

        {/* Rotating compass rose */}
        <G rotation={dialRotation} origin={`${cx}, ${cy}`}>
          {ticks}

          {/* Cardinal letters (Uzbek/International: Sh/N, Shq/E, J/S, G'/W) */}
          <SvgText
            x={cx}
            y={cy - labelR + 5}
            fill={colors.danger}
            fontSize={16}
            fontWeight="700"
            textAnchor="middle"
          >
            N
          </SvgText>
          <SvgText
            x={cx + labelR}
            y={cy + 6}
            fill={colors.textMuted}
            fontSize={14}
            fontWeight="600"
            textAnchor="middle"
          >
            E
          </SvgText>
          <SvgText
            x={cx}
            y={cy + labelR + 6}
            fill={colors.textMuted}
            fontSize={14}
            fontWeight="600"
            textAnchor="middle"
          >
            S
          </SvgText>
          <SvgText
            x={cx - labelR}
            y={cy + 6}
            fill={colors.textMuted}
            fontSize={14}
            fontWeight="600"
            textAnchor="middle"
          >
            W
          </SvgText>

          {/* Qibla direction arrow & Kaaba emblem inside the dial */}
          <G rotation={qiblaBearing} origin={`${cx}, ${cy}`}>
            {/* Guiding shaft */}
            <Line
              x1={cx}
              y1={cy}
              x2={cx}
              y2={cy - 108}
              stroke={isAligned ? '#10B981' : colors.gold}
              strokeWidth={3.5}
              strokeLinecap="round"
            />
            {/* Arrow head */}
            <Polygon
              points={`${cx},${cy - 128} ${cx - 10},${cy - 104} ${cx},${cy - 110} ${cx + 10},${cy - 104}`}
              fill={isAligned ? '#10B981' : colors.gold}
            />
            {/* Kaaba miniature icon near tip */}
            <G transform={`translate(${cx - 10}, ${cy - 78})`}>
              <Rect x={0} y={2} width={20} height={18} rx={2.5} fill="#111827" stroke={colors.gold} strokeWidth={1.2} />
              <Rect x={0} y={6} width={20} height={3.5} fill={colors.gold} />
              <Rect x={7} y={13} width={4} height={7} fill={colors.gold} opacity={0.85} />
            </G>
            {/* Subtle tail */}
            <Path
              d={`M ${cx} ${cy} L ${cx} ${cy + 50}`}
              stroke={isDark ? '#27594B' : '#C6DBD0'}
              strokeWidth={2}
              strokeLinecap="round"
            />
          </G>
        </G>

        {/* Fixed top phone pointer triangle */}
        <Polygon
          points={`${cx},2 ${cx - 9},18 ${cx + 9},18`}
          fill={isAligned ? '#10B981' : colors.primary}
        />

        {/* Center pivot */}
        <Circle cx={cx} cy={cy} r={10} fill={colors.primary} stroke="#FFFFFF" strokeWidth={2.5} />
        <Circle cx={cx} cy={cy} r={3.5} fill={colors.gold} />
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
