import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path, Polygon } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';

interface IslamicPatternHeaderProps {
  children: React.ReactNode;
  style?: ViewStyle;
  gradientColors?: readonly [string, string, ...string[]];
}

export const IslamicPatternHeader: React.FC<IslamicPatternHeaderProps> = ({
  children,
  style,
  gradientColors,
}) => {
  const { colors } = useTheme();
  const colorsTuple: readonly [string, string, ...string[]] = gradientColors ?? [
    colors.heroStart,
    colors.heroMid,
    colors.heroEnd,
  ];

  return (
    <LinearGradient
      colors={colorsTuple}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.container, style]}
    >
      {/* Subtle geometric Islamic lattice overlay */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%" viewBox="0 0 360 220" preserveAspectRatio="xMidYMid slice">
          <Polygon
            points="310,12 322,36 348,40 330,60 334,86 310,74 286,86 290,60 272,40 298,36"
            fill="none"
            stroke="#E5B94C"
            strokeOpacity={0.14}
            strokeWidth={1.2}
          />
          <Circle cx={310} cy={52} r={54} fill="none" stroke="#E5B94C" strokeOpacity={0.08} strokeWidth={1} />
          <Circle cx={28} cy={176} r={66} fill="none" stroke="#E5B94C" strokeOpacity={0.07} strokeWidth={1} />
          <Path
            d="M 110 220 Q 180 140 250 220"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity={0.06}
            strokeWidth={1.2}
          />
          <Circle cx={180} cy={24} r={2} fill="#E5B94C" fillOpacity={0.18} />
          <Circle cx={88} cy={54} r={1.8} fill="#E5B94C" fillOpacity={0.14} />
          <Circle cx={242} cy={112} r={1.8} fill="#E5B94C" fillOpacity={0.14} />
        </Svg>
      </View>
      {children}
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
});
