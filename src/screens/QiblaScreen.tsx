import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Magnetometer } from 'expo-sensors';
import { Ionicons } from '@expo/vector-icons';
import { IslamicPatternHeader } from '../components/IslamicPatternHeader';
import { QiblaCompassSvg } from '../components/QiblaCompassSvg';
import { useApp } from '../context/AppContext';
import {
  calculateDistanceToKaabaKm,
  calculateQiblaDirection,
  cardinalDirectionUz,
  formatDistanceKm,
  magnetometerToHeading,
  shortestAngleDiff,
  smoothAngle,
} from '../services/qibla';
import { getActiveSkyState } from '../theme/skyThemes';
import { useTheme } from '../theme/ThemeContext';

const ALIGN_TOLERANCE_DEG = 5;

export const QiblaScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { city, todayTimes, setCityPickerVisible } = useApp();
  const skyTheme = getActiveSkyState(todayTimes).theme;

  const [sensorAvailable, setSensorAvailable] = useState<boolean>(true);
  const [heading, setHeading] = useState<number>(0);
  const smoothedRef = useRef<number | null>(null);
  const wasAlignedRef = useRef<boolean>(false);

  const qiblaBearing = useMemo(
    () => calculateQiblaDirection(city.latitude, city.longitude),
    [city.latitude, city.longitude]
  );

  const distanceKm = useMemo(
    () => calculateDistanceToKaabaKm(city.latitude, city.longitude),
    [city.latitude, city.longitude]
  );

  useEffect(() => {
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
        Magnetometer.setUpdateInterval(65);
        subscription = Magnetometer.addListener((data) => {
          const raw = magnetometerToHeading(data.x, data.y);
          if (smoothedRef.current === null) {
            smoothedRef.current = raw;
          } else {
            smoothedRef.current = smoothAngle(smoothedRef.current, raw, 0.22);
          }
          setHeading(smoothedRef.current);
        });
      } catch {
        if (active) setSensorAvailable(false);
      }
    })();

    return () => {
      active = false;
      subscription?.remove();
    };
  }, []);

  const angleDiff = shortestAngleDiff(heading, qiblaBearing);
  const isAligned = sensorAvailable && Math.abs(angleDiff) <= ALIGN_TOLERANCE_DEG;

  useEffect(() => {
    if (isAligned && !wasAlignedRef.current) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    wasAlignedRef.current = isAligned;
  }, [isAligned]);

  const turnHint = useMemo(() => {
    if (!sensorAvailable) return "Magnetometr datchigi topilmadi — quyidagi burchakdan foydalaning";
    if (Math.abs(angleDiff) <= ALIGN_TOLERANCE_DEG) {
      return 'Qibla yo‘nalishi topildi!';
    }
    const abs = Math.round(Math.abs(angleDiff));
    return angleDiff > 0
      ? `Telefonni o‘ngga ${abs}° buring`
      : `Telefonni chapga ${abs}° buring`;
  }, [sensorAvailable, angleDiff]);

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <IslamicPatternHeader
        gradientColors={skyTheme.headerGradient}
        style={{
          paddingTop: insets.top + 12,
          paddingHorizontal: 18,
          paddingBottom: 18,
          borderBottomLeftRadius: 28,
          borderBottomRightRadius: 28,
        }}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerTitle}>Qibla kompasi</Text>
            <Text style={styles.headerSub}>Ka‘ba yo‘nalishi (Makka)</Text>
          </View>
          <TouchableOpacity
            onPress={() => setCityPickerVisible(true)}
            style={styles.cityChip}
          >
            <Ionicons name="location" size={14} color="#FDE68A" />
            <Text style={styles.cityChipText} numberOfLines={1}>
              {city.uzName}
            </Text>
          </TouchableOpacity>
        </View>
      </IslamicPatternHeader>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 112 + insets.bottom }]}>
        {/* Status Banner */}
        <View
          style={[
            styles.statusBanner,
            {
              backgroundColor: isAligned
                ? isDark
                  ? '#0E4233'
                  : '#DCFCE7'
                : colors.surface,
              borderColor: isAligned ? '#10B981' : colors.border,
            },
          ]}
        >
          <Ionicons
            name={isAligned ? 'checkmark-circle' : 'compass'}
            size={20}
            color={isAligned ? '#10B981' : colors.gold}
          />
          <Text
            style={[
              styles.statusText,
              { color: isAligned ? (isDark ? '#6EE7B7' : '#065F46') : colors.text },
            ]}
          >
            {turnHint}
          </Text>
        </View>

        {/* Compass Dial */}
        <View style={styles.compassWrap}>
          <QiblaCompassSvg
            heading={sensorAvailable ? heading : 0}
            qiblaBearing={qiblaBearing}
            isAligned={isAligned}
            size={290}
          />
        </View>

        {/* Readout cards */}
        <View style={styles.statsRow}>
          <View
            style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Qibla burchagi</Text>
            <Text style={[styles.statValue, { color: colors.goldText }]}>
              {Math.round(qiblaBearing)}°
            </Text>
            <Text style={[styles.statSub, { color: colors.textMuted }]}>
              {cardinalDirectionUz(qiblaBearing)}
            </Text>
          </View>

          <View
            style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Ka‘bagacha masofa</Text>
            <Text style={[styles.statValue, { color: colors.primaryLight }]}>
              {formatDistanceKm(distanceKm)}
            </Text>
            <Text style={[styles.statSub, { color: colors.textMuted }]}>
              {city.uzName}dan
            </Text>
          </View>
        </View>

        {sensorAvailable && (
          <View
            style={[
              styles.headingRow,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.headingLabel, { color: colors.textMuted }]}>
              Telefon yo‘nalishi (shimolga nisbatan)
            </Text>
            <Text style={[styles.headingVal, { color: colors.text }]}>
              {Math.round(heading)}° · {cardinalDirectionUz(heading)}
            </Text>
          </View>
        )}

        {/* Calibration tip */}
        <View
          style={[
            styles.tipCard,
            { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
          ]}
        >
          <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
          <Text style={[styles.tipText, { color: colors.textMuted }]}>
            Aniq natija uchun telefonni tekis ushlab, metall buyumlardan uzoqroqda turing. Agar
            kompas adashsa, telefonni havoda «8» shaklida bir necha marta aylantirib sozlang.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  headerSub: {
    color: 'rgba(236,253,245,0.82)',
    fontSize: 13,
    marginTop: 2,
  },
  cityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 99,
    maxWidth: 145,
  },
  cityChipText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  content: {
    padding: 16,
    paddingBottom: 32,
    alignItems: 'center',
  },
  statusBanner: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
    borderWidth: 1.4,
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  statusText: {
    fontSize: 14.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  compassWrap: {
    marginVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  statSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  headingRow: {
    width: '100%',
    marginTop: 12,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headingLabel: {
    fontSize: 12.5,
    flex: 1,
  },
  headingVal: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  tipCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 14,
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
  },
  tipText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
  },
});
