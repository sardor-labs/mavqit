import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { Accelerometer, DeviceMotion, Magnetometer } from 'expo-sensors';
import { Ionicons } from '@expo/vector-icons';
import { QiblaCompassSvg } from '../components/QiblaCompassSvg';
import { useApp } from '../context/AppContext';
import { detectCurrentCity } from '../services/citySearch';
import {
  calculateDistanceToKaabaKm,
  calculateQiblaDirection,
  cardinalDirectionUz,
  computeTiltCompensatedHeading,
  deviceMotionAlphaToHeading,
  formatDistanceKm,
  magnetometerToHeading,
  shortestAngleDiff,
  smoothAngle,
} from '../services/qibla';
import { useTheme } from '../theme/ThemeContext';

const ALIGN_TOLERANCE_DEG = 5;

type SensorMode = '3d-true' | '3d-mag' | 'heading' | 'accel-mag' | 'none';

export const QiblaScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const { colors } = useTheme();
  const { city, setCity, setCityPickerVisible } = useApp();

  const [sensorAvailable, setSensorAvailable] = useState<boolean>(true);
  const [sensorMode, setSensorMode] = useState<SensorMode>('3d-mag');
  const [displayHeading, setDisplayHeading] = useState<number>(0);
  const [isAligned, setIsAligned] = useState<boolean>(false);
  const [compassAccuracy, setCompassAccuracy] = useState<number | null>(null);
  const [locating, setLocating] = useState<boolean>(false);

  // Native driver animations — zero React re-renders while spinning!
  const dialRotateAnim = useRef(new Animated.Value(0)).current;
  const needleRotateAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  const smoothedRef = useRef<number | null>(null);
  const continuousHeadingRef = useRef<number | null>(null);
  const lastUiHeadingRef = useRef<number | null>(null);
  const lastUiTimeRef = useRef<number>(0);
  const wasAlignedRef = useRef<boolean>(false);
  const declinationRef = useRef<number>(0);
  const hasTrueNorthRef = useRef<boolean>(false);

  const qiblaBearing = useMemo(
    () => calculateQiblaDirection(city.latitude, city.longitude),
    [city.latitude, city.longitude]
  );
  const qiblaBearingRef = useRef<number>(qiblaBearing);
  qiblaBearingRef.current = qiblaBearing;

  const distanceKm = useMemo(
    () => calculateDistanceToKaabaKm(city.latitude, city.longitude),
    [city.latitude, city.longitude]
  );

  // Immediately re-aim needle when city changes
  useEffect(() => {
    const curContinuous = continuousHeadingRef.current ?? 0;
    Animated.timing(needleRotateAnim, {
      toValue: qiblaBearing - curContinuous,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    const curHeading = smoothedRef.current ?? 0;
    const alignedNow = sensorAvailable && Math.abs(shortestAngleDiff(curHeading, qiblaBearing)) <= ALIGN_TOLERANCE_DEG;
    setIsAligned(alignedNow);
  }, [qiblaBearing, needleRotateAnim, sensorAvailable]);

  const applyHeadingSample = useCallback(
    (rawHeading: number) => {
      if (!Number.isFinite(rawHeading)) return;
      const normRaw = ((rawHeading % 360) + 360) % 360;

      if (smoothedRef.current === null || continuousHeadingRef.current === null) {
        smoothedRef.current = normRaw;
        continuousHeadingRef.current = normRaw;
        dialRotateAnim.setValue(-normRaw);
        needleRotateAnim.setValue(qiblaBearingRef.current - normRaw);
      } else {
        const prevMod = smoothedRef.current;
        const nextMod = smoothAngle(prevMod, normRaw, 0.25);
        const delta = shortestAngleDiff(prevMod, nextMod);
        smoothedRef.current = nextMod;
        continuousHeadingRef.current += delta;

        const targetContinuous = continuousHeadingRef.current;
        Animated.parallel([
          Animated.timing(dialRotateAnim, {
            toValue: -targetContinuous,
            duration: 90,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(needleRotateAnim, {
            toValue: qiblaBearingRef.current - targetContinuous,
            duration: 90,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
        ]).start();
      }

      const curMod = smoothedRef.current;
      const diff = shortestAngleDiff(curMod, qiblaBearingRef.current);
      const alignedNow = Math.abs(diff) <= ALIGN_TOLERANCE_DEG;
      if (alignedNow !== wasAlignedRef.current) {
        wasAlignedRef.current = alignedNow;
        setIsAligned(alignedNow);
      }

      // Throttle text readout state updates so React JS thread stays idle
      const nowMs = Date.now();
      if (
        lastUiHeadingRef.current === null ||
        (Math.abs(shortestAngleDiff(lastUiHeadingRef.current, curMod)) >= 2 &&
          nowMs - lastUiTimeRef.current >= 140)
      ) {
        lastUiHeadingRef.current = curMod;
        lastUiTimeRef.current = nowMs;
        setDisplayHeading(curMod);
      }
    },
    [dialRotateAnim, needleRotateAnim]
  );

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

  useEffect(() => {
    // Battery optimization: only run sensors while Qibla tab is visible
    if (!isFocused) return;

    let active = true;
    const cleanups: Array<() => void> = [];
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

    const addSub = (sub: { remove: () => void } | null) => {
      if (sub) cleanups.push(() => sub.remove());
    };

    const startAccelMagFallback = async () => {
      if (!active) return;
      try {
        const magOk = await Magnetometer.isAvailableAsync();
        if (!active) return;
        if (!magOk) {
          setSensorAvailable(false);
          setSensorMode('none');
          return;
        }
        const accelOk = await Accelerometer.isAvailableAsync();
        if (!active) return;

        setSensorAvailable(true);
        setSensorMode('accel-mag');

        let latestAccel: { x: number; y: number; z: number } | null = null;
        if (accelOk) {
          Accelerometer.setUpdateInterval(50);
          addSub(
            Accelerometer.addListener((a) => {
              latestAccel = a;
            })
          );
        }

        Magnetometer.setUpdateInterval(45);
        addSub(
          Magnetometer.addListener((m) => {
            let heading: number | null = null;
            if (latestAccel) {
              heading = computeTiltCompensatedHeading(
                latestAccel.x,
                latestAccel.y,
                latestAccel.z,
                m.x,
                m.y,
                m.z
              );
            }
            if (heading === null) {
              heading = magnetometerToHeading(m.x, m.y);
            }
            applyHeadingSample(heading + declinationRef.current);
          })
        );
      } catch {
        if (active) {
          setSensorAvailable(false);
          setSensorMode('none');
        }
      }
    };

    const startLocationHeadingFallback = async (): Promise<boolean> => {
      try {
        const perm = await Location.getForegroundPermissionsAsync();
        if (!perm.granted || !active) return false;
        const sub = await Location.watchHeadingAsync((h) => {
          if (!active) return;
          if (typeof h.accuracy === 'number' && h.accuracy >= 0) {
            setCompassAccuracy(h.accuracy);
          }
          const useTrue = typeof h.trueHeading === 'number' && h.trueHeading >= 0;
          if (useTrue) {
            setSensorMode('heading');
            setSensorAvailable(true);
            applyHeadingSample(h.trueHeading);
          } else if (typeof h.magHeading === 'number' && h.magHeading >= 0) {
            setSensorMode('heading');
            setSensorAvailable(true);
            applyHeadingSample(h.magHeading);
          }
        });
        if (!active) {
          sub.remove();
          return false;
        }
        addSub(sub);
        return true;
      } catch {
        return false;
      }
    };

    (async () => {
      if (Platform.OS === 'ios') {
        const ok = await startLocationHeadingFallback();
        if (!ok) {
          await startAccelMagFallback();
        }
        return;
      }

      // Android: Hardware-fused DeviceMotion (TYPE_ROTATION_VECTOR) + optional True North declination
      let gotMotionSample = false;
      let dmSub: { remove: () => void } | null = null;

      try {
        const dmAvailable = await DeviceMotion.isAvailableAsync();
        if (!active) return;

        // Passively grab local magnetic declination & calibration accuracy if location permission already granted
        Location.getForegroundPermissionsAsync()
          .then(async (perm) => {
            if (!perm.granted || !active) return;
            const headingSub = await Location.watchHeadingAsync((h) => {
              if (!active) return;
              if (typeof h.accuracy === 'number' && h.accuracy >= 0) {
                setCompassAccuracy(h.accuracy);
              }
              if (
                typeof h.trueHeading === 'number' &&
                h.trueHeading >= 0 &&
                typeof h.magHeading === 'number' &&
                h.magHeading >= 0
              ) {
                declinationRef.current = shortestAngleDiff(h.magHeading, h.trueHeading);
                if (!hasTrueNorthRef.current) {
                  hasTrueNorthRef.current = true;
                  if (gotMotionSample) setSensorMode('3d-true');
                }
              }
            });
            if (!active) {
              headingSub.remove();
            } else {
              addSub(headingSub);
            }
          })
          .catch(() => {
            // Silent fallback to magnetic north
          });

        if (dmAvailable) {
          setSensorAvailable(true);
          setSensorMode(hasTrueNorthRef.current ? '3d-true' : '3d-mag');
          DeviceMotion.setUpdateInterval(35);
          dmSub = DeviceMotion.addListener((data) => {
            const alpha = data.rotation?.alpha;
            if (typeof alpha === 'number' && Number.isFinite(alpha)) {
              if (!gotMotionSample) {
                gotMotionSample = true;
                if (fallbackTimer) {
                  clearTimeout(fallbackTimer);
                  fallbackTimer = null;
                }
                setSensorMode(hasTrueNorthRef.current ? '3d-true' : '3d-mag');
              }
              const magHeading = deviceMotionAlphaToHeading(alpha);
              applyHeadingSample(magHeading + declinationRef.current);
            }
          });
          addSub(dmSub);

          // If DeviceMotion stays silent for 900ms, switch cleanly to fallback
          fallbackTimer = setTimeout(async () => {
            if (!active || gotMotionSample) return;
            dmSub?.remove();
            const headingOk = await startLocationHeadingFallback();
            if (!headingOk) {
              await startAccelMagFallback();
            }
          }, 900);
          return;
        }
      } catch {
        // Fall through to fallback
      }

      const headingOk = await startLocationHeadingFallback();
      if (!headingOk) {
        await startAccelMagFallback();
      }
    })();

    return () => {
      active = false;
      if (fallbackTimer) clearTimeout(fallbackTimer);
      for (const fn of cleanups) {
        try {
          fn();
        } catch {
          // Safe cleanup
        }
      }
    };
  }, [isFocused, applyHeadingSample]);

  useEffect(() => {
    Animated.timing(glowAnim, {
      toValue: isAligned ? 1 : 0,
      duration: 280,
      useNativeDriver: true,
    }).start();

    if (isAligned) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }, [isAligned, glowAnim]);

  const angleDiff = shortestAngleDiff(displayHeading, qiblaBearing);

  const turnHint = useMemo(() => {
    if (!sensorAvailable) return 'Datchik topilmadi';
    if (isAligned) return 'Topildi! ✓';
    const abs = Math.round(Math.abs(angleDiff));
    return angleDiff > 0 ? `${abs}° o‘ngga →` : `← ${abs}° chapga`;
  }, [sensorAvailable, isAligned, angleDiff]);

  const sensorSubtitle = useMemo(() => {
    const dir = cardinalDirectionUz(qiblaBearing);
    if (sensorMode === '3d-true') return `3D Aniq Kompas · True North · ${dir}`;
    if (sensorMode === '3d-mag') return `3D Aniq Kompas · ${dir}`;
    if (sensorMode === 'heading') return `Kompas · ${dir}`;
    if (sensorMode === 'accel-mag') return `Qiyalikka mos kompas · ${dir}`;
    return `Usturlob Medalyon · ${dir}`;
  }, [sensorMode, qiblaBearing]);

  const needsCalibration =
    sensorAvailable && compassAccuracy !== null && compassAccuracy <= 1;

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
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.text }]}>Qibla Yo‘nalishi</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]} numberOfLines={1}>
              {sensorSubtitle}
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

        {/* Radiant Modernized 1D Usturlob Medalyon Compass (60fps native driver) */}
        <View style={styles.compassWrap}>
          <QiblaCompassSvg
            dialRotateAnim={dialRotateAnim}
            needleRotateAnim={needleRotateAnim}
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
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={[styles.bigBearing, { color: isAligned ? '#34D399' : colors.text }]}>
              {Math.round(qiblaBearing)}° · {formatDistanceKm(distanceKm)}
            </Text>
            <Text style={[styles.subBearing, { color: colors.textMuted }]} numberOfLines={1}>
              {sensorAvailable
                ? `Telefon yo‘nalishi: ${Math.round(displayHeading)}° (${cardinalDirectionUz(displayHeading)})`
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
            {
              backgroundColor: needsCalibration
                ? 'rgba(245, 158, 11, 0.12)'
                : colors.surface,
              borderColor: needsCalibration ? '#F59E0B' : colors.border,
            },
          ]}
        >
          <Ionicons
            name={needsCalibration ? 'warning-outline' : 'infinite-outline'}
            size={19}
            color={needsCalibration ? '#F59E0B' : colors.gold}
          />
          <Text
            style={[
              styles.tipText,
              { color: needsCalibration ? colors.text : colors.textMuted },
            ]}
          >
            {needsCalibration
              ? 'Kompas aniqligi past! Metall buyumlardan uzoqlashib, telefonni havoda «8» shaklida aylantiring.'
              : '3D sensor faol — telefon biroz qiyshaygan bo‘lsa ham aniq ishlaydi. Agar og‘sa, «8» shaklida aylantirib sozlang.'}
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
    fontSize: 12,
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
    maxWidth: 140,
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
