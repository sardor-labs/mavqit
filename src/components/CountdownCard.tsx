import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NextPrayerInfo } from '../types';

interface CountdownCardProps {
  nextInfo: NextPrayerInfo | null;
  methodShortName: string;
  school: 1 | 0;
  isOffline: boolean;
  onPressPlayAzon?: () => void;
  isPlayingAzon?: boolean;
}

export const CountdownCard: React.FC<CountdownCardProps> = ({
  nextInfo,
  methodShortName,
  school,
  isOffline,
}) => {
  const progressPct = nextInfo ? Math.max(4, Math.min(100, Math.round(nextInfo.progress * 100))) : 0;

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.badge}>
          <Ionicons name="time-outline" size={14} color="#F5D06C" />
          <Text style={styles.badgeText}>
            {nextInfo?.isTomorrow ? 'Ertaga · Keyingi namoz' : 'Keyingi namoz'}
          </Text>
        </View>
        <View style={styles.sourcePill}>
          <View style={[styles.dot, { backgroundColor: isOffline ? '#F59E0B' : '#34D399' }]} />
          <Text style={styles.sourceText} numberOfLines={1}>
            {isOffline ? 'Oflayn' : methodShortName}
          </Text>
        </View>
      </View>

      <View style={styles.mainRow}>
        <View style={styles.prayerCol}>
          <Text style={styles.prayerName}>{nextInfo?.nextName ?? 'Yuklanmoqda...'}</Text>
          <Text style={styles.prayerTime}>
            {nextInfo?.nextTime ? `Vaqti: ${nextInfo.nextTime}` : ' '}
            {school === 1 ? '  ·  Hanafiy' : '  ·  Shafi‘iy'}
          </Text>
        </View>
        <View style={styles.timerCol}>
          <Text style={styles.countdownLabel}>Qolgan vaqt</Text>
          <Text style={styles.countdown}>{nextInfo?.remainingFormatted ?? '--:--:--'}</Text>
        </View>
      </View>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(229, 185, 76, 0.35)',
    padding: 16,
    marginTop: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  badgeText: {
    color: '#F5D06C',
    fontSize: 12,
    fontWeight: '600',
  },
  sourcePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0, 0, 0, 0.22)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 99,
    maxWidth: 170,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  sourceText: {
    color: '#ECFDF5',
    fontSize: 10.5,
    fontWeight: '600',
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 14,
    gap: 10,
  },
  prayerCol: {
    flex: 1,
  },
  prayerName: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  prayerTime: {
    color: 'rgba(236, 253, 245, 0.85)',
    fontSize: 13,
    marginTop: 3,
    fontWeight: '500',
  },
  timerCol: {
    alignItems: 'flex-end',
  },
  countdownLabel: {
    color: 'rgba(236, 253, 245, 0.72)',
    fontSize: 11,
    marginBottom: 2,
  },
  countdown: {
    color: '#FDE68A',
    fontSize: 28,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  progressTrack: {
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: 99,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#E5B94C',
    borderRadius: 99,
  },
});
