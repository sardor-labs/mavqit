import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgLinearGradient,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';

export const GlassSplashOverlay: React.FC = () => {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [visible, setVisible] = useState(true);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(0.86)).current;
  const emblemOpacity = useRef(new Animated.Value(0)).current;
  const textTranslate = useRef(new Animated.Value(10)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(emblemOpacity, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        tension: 60,
        useNativeDriver: true,
      }),
      Animated.timing(textTranslate, {
        toValue: 0,
        duration: 480,
        delay: 140,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 320,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setVisible(false);
      });
    }, 640);

    return () => clearTimeout(timer);
  }, [emblemOpacity, fadeAnim, scaleAnim, textTranslate]);

  if (!visible) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.overlay, { opacity: fadeAnim }]}
    >
      <LinearGradient
        colors={['#041A1D', '#0A3B3C', '#031215']}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Soft cyan & gold radial aurora backdrop */}
      <Svg
        width={Math.ceil(windowWidth) + 2}
        height={Math.ceil(windowHeight) + 2}
        viewBox="0 0 400 800"
        preserveAspectRatio="none"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <RadialGradient id="spAuraCyan" cx="34%" cy="38%" r="48%">
            <Stop offset="0%" stopColor="#34D399" stopOpacity={0.26} />
            <Stop offset="100%" stopColor="#000000" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="spAuraGold" cx="70%" cy="35%" r="42%">
            <Stop offset="0%" stopColor="#F5D780" stopOpacity={0.18} />
            <Stop offset="100%" stopColor="#000000" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={136} cy={304} r={220} fill="url(#spAuraCyan)" />
        <Circle cx={280} cy={280} r={190} fill="url(#spAuraGold)" />
      </Svg>

      <Animated.View
        style={[
          styles.centerBox,
          {
            opacity: emblemOpacity,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <Svg width={156} height={156} viewBox="0 0 512 512">
          <Defs>
            <SvgLinearGradient id="spGlass" x1="15%" y1="10%" x2="88%" y2="92%">
              <Stop offset="0%" stopColor="#ECFEFF" stopOpacity={0.72} />
              <Stop offset="38%" stopColor="#6EE7B7" stopOpacity={0.34} />
              <Stop offset="72%" stopColor="#0F766E" stopOpacity={0.28} />
              <Stop offset="100%" stopColor="#F5D780" stopOpacity={0.58} />
            </SvgLinearGradient>
            <SvgLinearGradient id="spRim" x1="10%" y1="5%" x2="90%" y2="95%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.96} />
              <Stop offset="45%" stopColor="#99F6E4" stopOpacity={0.72} />
              <Stop offset="100%" stopColor="#FDE68A" stopOpacity={0.95} />
            </SvgLinearGradient>
            <RadialGradient id="spOrb" cx="38%" cy="32%" r="65%">
              <Stop offset="0%" stopColor="#FFFBEB" />
              <Stop offset="48%" stopColor="#F5D780" />
              <Stop offset="100%" stopColor="#C9962B" />
            </RadialGradient>
          </Defs>
          <Circle
            cx={256}
            cy={256}
            r={196}
            fill="#FFFFFF"
            fillOpacity={0.03}
            stroke="#99F6E4"
            strokeOpacity={0.22}
            strokeWidth={2}
          />
          <Path
            d="M 314 118 A 142 142 0 1 0 382 326 A 114 114 0 1 1 314 118 Z"
            fill="url(#spGlass)"
            stroke="url(#spRim)"
            strokeWidth={3.6}
            strokeLinejoin="round"
          />
          <Path
            d="M 218 144 A 126 126 0 0 0 144 278"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity={0.72}
            strokeWidth={3.2}
            strokeLinecap="round"
          />
          <Circle cx={316} cy={206} r={28} fill="#FDE68A" fillOpacity={0.26} />
          <Circle cx={316} cy={206} r={14} fill="url(#spOrb)" />
          <Path
            d="M 316 172 L 320 198 L 346 206 L 320 214 L 316 240 L 312 214 L 286 206 L 312 198 Z"
            fill="#FFFBEB"
            fillOpacity={0.82}
          />
        </Svg>

        <Animated.View
          style={[
            styles.wordmark,
            { transform: [{ translateY: textTranslate }] },
          ]}
        >
          <Text style={styles.brand}>Mavqit</Text>
          <Text style={styles.tagline}>NAMOZ VAQTLARI</Text>
        </Animated.View>
      </Animated.View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Aniq vaqt · Qibla · Qur’on</Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#041A1D',
  },
  centerBox: {
    alignItems: 'center',
    gap: 18,
  },
  wordmark: {
    alignItems: 'center',
  },
  brand: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  tagline: {
    color: 'rgba(153, 246, 228, 0.82)',
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 2.6,
    marginTop: 4,
  },
  footer: {
    position: 'absolute',
    bottom: 42,
  },
  footerText: {
    color: 'rgba(255, 255, 255, 0.45)',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});
