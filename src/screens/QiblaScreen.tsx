import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Magnetometer } from 'expo-sensors';
import { Ionicons } from '@expo/vector-icons';
import { QiblaCompassSvg } from '../components/QiblaCompassSvg';
import { useApp } from '../context/AppContext';
import { detectCurrentCity } from '../services/citySearch';
import {
  calculateDistanceToKaabaKm,
  calculateQiblaDirection,
  cardinalDirectionUz,
  formatDistanceKm,
  magnetometerToHeading,
  shortestAngleDiff,
  smoothAngle,
} from '../services/qibla';
import { useTheme } from '../theme/ThemeContext';

const ALIGN_TOLERANCE_DEG = 5;

export const QiblaScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const { colors } = useTheme();
  const { city, setCity, setCityPickerVisible } = useApp();

  const [sensorAvailable, setSensorAvailable] = useState<boolean>(true);
  const [heading, setHeading] = useState<number>(0);
  const [locating, setLocating] = useState<boolean>(false);
  const smoothedRef = useRef<number | null>(null);
  const lastReportedHeadingRef = useRef<number | null>(null);
  const wasAlignedRef = useRef<boolean>(false);
  const glowAnim = useRef(new Animated.Value(0)).current;

  const handleRefreshGps = async () => {
    if (locating) return;
    setLocating(true);
    const res = await detectCurrentCity();
    setLocating(false);
    if (res.city) {
      setCity(res.city);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else if (res.error) {
      Alert.alert('GPS', res.error);
    }
  };

  const qiblaBearing = useMemo(
    () => calculateQiblaDirection(city.latitude, city.longitude),
    [city.latitude, city.longitude]
  );

  const distanceKm = useMemo(
    () => calculateDistanceToKaabaKm(city.latitude, city.longitude),
    [city.latitude, city.longitude]
  );

  useEffect(() => {
    // Battery optimization: only run Magnetometer while Qibla tab is visible
    if (!isFocused) return;
    let subscription: { remove: () => void } | null = null;
    let active = true;

    (async () => {
      try {
        const available = await Magnetometer.isAvailableAsync();
        if (!active) return;
        if (!available) {
          setSensorAvailable(false);
          return;
        }
        setSensorAvailable(true);
        Magnetometer.setUpdateInterval(60);
        subscription = Magnetometer.addListener((data) => {
          const raw = magnetometerToHeading(data.x, data.y);
          if (smoothedRef.current === null) {
            smoothedRef.current = raw;
          } else {
            smoothedRef.current = smoothAngle(smoothedRef.current, raw, 0.22);
          }
          if (
            lastReportedHeadingRef.current === null ||
            Math.abs(shortestAngleDiff(lastReportedHeadingRef.current, smoothedRef.current)) >= 0.7
          ) {
            lastReportedHeadingRef.current = smoothedRef.current;
            setHeading(smoothedRef.current);
          }
        });
      } catch {
        if (active) setSensorAvailable(false);
      }
    })();

    return () => {
      active = false;
      subscription?.remove();
    };
  }, [isFocused]);

  const angleDiff = shortestAngleDiff(heading, qiblaBearing);
  const isAligned = sensorAvailable && Math.abs(angleDiff) <= ALIGN_TOLERANCE_DEG;

  useEffect(() => {
    Animated.timing(glowAnim, {
      toValue: isAligned ? 1 : 0,
      duration: 280,
      useNativeDriver: true,
    }).start();

    if (isAligned && !wasAlignedRef.current) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    wasAlignedRef.current = isAligned;
  }, [isAligned, glowAnim]);

  const turnHint = useMemo(() => {
    if (!sensorAvailable) return 'Datchik topilmadi';
    if (isAligned) return 'Topildi! ✓';
    const abs = Math.round(Math.abs(angleDiff));
    return angleDiff > 0 ? `${abs}° o‘ngga →` : `← ${abs}° chapga`;
  }, [sensorAvailable, isAligned, angleDiff]);

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      {/* Subtle full-screen emerald lock glow when aligned */}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: '#10B981',
            opacity: glowAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 0.09],
            }),
          },
        ]}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 14, paddingBottom: 112 + insets.bottom },
        ]}
      >
        {/* Minimal Luxury Header */}
        <View style={styles.topRow}>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Qibla Yo‘nalishi</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              Usturlob Medalyon · {cardinalDirectionUz(qiblaBearing)}
            </Text>
          </View>
          <View style={styles.rightBtns}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleRefreshGps}
              disabled={locating}
              style={[
                styles.gpsMiniBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              {locating ? (
                <ActivityIndicator size="small" color={colors.gold} />
              ) : (
                <Ionicons name="locate" size={16} color={colors.gold} />
              )}
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setCityPickerVisible(true)}
              style={[
                styles.cityPill,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Ionicons name="location" size={14} color={colors.gold} />
              <Text style={[styles.cityText, { color: colors.text }]} numberOfLines={1}>
                {city.uzName}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Radiant Modernized 1D Usturlob Medalyon Compass */}
        <View style={styles.compassWrap}>
          <QiblaCompassSvg
            heading={sensorAvailable ? heading : 0}
            qiblaBearing={qiblaBearing}
            isAligned={isAligned}
            size={308}
          />
        </View>

        {/* Primary Lock & Distance Bar */}
        <View
          style={[
            styles.readoutCard,
            {
              backgroundColor: isAligned ? 'rgba(16, 185, 129, 0.14)' : colors.surface,
              borderColor: isAligned ? '#34D399' : colors.border,
            },
          ]}
        >
          <View>
            <Text style={[styles.bigBearing, { color: isAligned ? '#34D399' : colors.text }]}>
              {Math.round(qiblaBearing)}° · {formatDistanceKm(distanceKm)}
            </Text>
            <Text style={[styles.subBearing, { color: colors.textMuted }]}>
              {sensorAvailable
                ? `Telefon yo‘nalishi: ${Math.round(heading)}° (${cardinalDirectionUz(heading)})`
                : 'Telefonni shimolga qaratib burchakni o‘lchang'}
            </Text>
          </View>

          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: isAligned ? '#34D399' : colors.goldSoft,
                borderColor: isAligned ? '#34D399' : colors.gold,
              },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                { color: isAligned ? '#050507' : colors.goldText },
              ]}
            >
              {turnHint}
            </Text>
          </View>
        </View>

        {/* Minimal Calibration Note */}
        <View
          style={[
            styles.tipCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="infinite-outline" size={19} color={colors.gold} />
          <Text style={[styles.tipText, { color: colors.textMuted }]}>
            Telefonni tekis ushlang. Agar kompas og‘sa, havoda «8» shaklida bir necha marta
            aylantirib sozlang.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    paddingHorizontal: 18,
    alignItems: 'center',
  },
  topRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  subtitle: {
    fontSize: 12.5,
    marginTop: 2,
  },
  rightBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  gpsMiniBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 99,
    borderWidth: 1,
    maxWidth: 145,
  },
  cityText: {
    fontSize: 13,
    fontWeight: '700',
  },
  compassWrap: {
    marginTop: 28,
    marginBottom: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  readoutCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderRadius: 20,
    borderWidth: 1.4,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  bigBearing: {
    fontSize: 18,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  subBearing: {
    fontSize: 11.5,
    marginTop: 2,
  },
  statusPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 99,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  tipCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  tipText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
});
