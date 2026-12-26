import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { PRAYER_NAMES_UZ, PRAYER_SUBTITLES_UZ } from '../data/islamicDates';
import { useTheme } from '../theme/ThemeContext';
import { NotifiablePrayerKey, PrayerKey } from '../types';

interface PrayerRowProps {
  prayerKey: PrayerKey;
  time: string;
  isNext: boolean;
  isPassed: boolean;
  isPrayed?: boolean;
  onTogglePrayed?: (key: NotifiablePrayerKey) => void;
  isNotificationEnabled?: boolean;
  notificationsMasterEnabled?: boolean;
  onToggleNotification?: (key: NotifiablePrayerKey) => void;
  school?: 1 | 0;
}

const PRAYER_ICONS: Record<PrayerKey, keyof typeof Ionicons.glyphMap> = {
  Fajr: 'moon-outline',
  Sunrise: 'sunny-outline',
  Dhuhr: 'sunny',
  Asr: 'partly-sunny-outline',
  Maghrib: 'cloudy-night-outline',
  Isha: 'moon',
};

export const PrayerRow: React.FC<PrayerRowProps> = ({
  prayerKey,
  time,
  isNext,
  isPassed,
  isPrayed = false,
  onTogglePrayed,
  isNotificationEnabled = false,
  notificationsMasterEnabled = false,
  onToggleNotification,
  school = 1,
}) => {
  const { colors, isDark } = useTheme();
  const isSunrise = prayerKey === 'Sunrise';
  const subtitle =
    prayerKey === 'Asr'
      ? school === 1
        ? 'Ikkinchi yarmi · Hanafiy'
        : 'Ikkinchi yarmi · Shafi‘iy'
      : PRAYER_SUBTITLES_UZ[prayerKey];

  const rowBg = isNext
    ? isDark
      ? '#0D382C'
      : '#E9F7EF'
    : isPrayed && !isSunrise
    ? isDark
      ? '#0A2820'
      : '#F2FAF5'
    : colors.surface;

  const rowBorder = isNext
    ? colors.gold
    : isPrayed && !isSunrise
    ? isDark
      ? '#1B5A48'
      : '#B7E4CC'
    : isDark
    ? 'rgba(255,255,255,0.05)'
    : 'rgba(6,78,59,0.06)';

  const handleToggleCheck = () => {
    if (isSunrise || !onTogglePrayed) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onTogglePrayed(prayerKey);
  };

  return (
    <View
      style={[
        styles.row,
        {
          backgroundColor: rowBg,
          borderColor: rowBorder,
          borderWidth: isNext ? 1.6 : 1,
          shadowColor: isNext ? colors.gold : '#064E3B',
          shadowOpacity: isNext ? 0.18 : isDark ? 0.25 : 0.06,
          opacity: isPassed && !isNext && !isPrayed ? 0.72 : 1,
        },
      ]}
    >
      {/* Left Interactive Check Circle for 5 Fard Prayers */}
      {isSunrise ? (
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: isDark ? '#2B2412' : '#FEF3C7' },
          ]}
        >
          <Ionicons name={PRAYER_ICONS[prayerKey]} size={19} color={colors.gold} />
        </View>
      ) : (
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={handleToggleCheck}
          hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
          style={[
            styles.checkCircle,
            {
              backgroundColor: isPrayed
                ? '#10B981'
                : isNext
                ? colors.primary
                : isDark
                ? '#14362D'
                : '#EFF6F2',
              borderColor: isPrayed
                ? '#10B981'
                : isNext
                ? colors.gold
                : isDark
                ? '#27594A'
                : '#CBE0D5',
            },
          ]}
        >
          {isPrayed ? (
            <Ionicons name="checkmark" size={19} color="#FFFFFF" />
          ) : (
            <Ionicons
              name={PRAYER_ICONS[prayerKey]}
              size={18}
              color={isNext ? '#FFFFFF' : colors.primary}
            />
          )}
        </TouchableOpacity>
      )}

      {/* Middle Name + Subtitle */}
      <TouchableOpacity
        style={styles.info}
        activeOpacity={isSunrise ? 1 : 0.7}
        onPress={isSunrise ? undefined : handleToggleCheck}
      >
        <View style={styles.nameLine}>
          <Text
            style={[
              styles.name,
              {
                color: isNext ? (isDark ? '#ECFDF5' : colors.primaryDark) : colors.text,
                fontWeight: isNext ? '800' : '700',
                textDecorationLine: 'none',
              },
            ]}
          >
            {PRAYER_NAMES_UZ[prayerKey]}
          </Text>
          {isNext && (
            <View style={[styles.nextBadge, { backgroundColor: colors.gold }]}>
              <Text style={styles.nextBadgeText}>KEYINGI</Text>
            </View>
          )}
          {!isNext && isPrayed && !isSunrise && (
            <View
              style={[
                styles.prayedBadge,
                { backgroundColor: isDark ? 'rgba(16,185,129,0.2)' : '#DCFCE7' },
              ]}
            >
              <Text style={[styles.prayedBadgeText, { color: isDark ? '#6EE7B7' : '#047857' }]}>
                O‘qildi
              </Text>
            </View>
          )}
        </View>
        <Text style={[styles.subtitle, { color: colors.textMuted }]} numberOfLines={1}>
          {subtitle}
        </Text>
      </TouchableOpacity>

      {/* Time */}
      <Text
        style={[
          styles.time,
          {
            color: isNext ? (isDark ? colors.gold : colors.primaryDark) : colors.text,
            fontWeight: isNext ? '800' : '700',
          },
        ]}
      >
        {time || '--:--'}
      </Text>

      {/* Notification Bell */}
      {isSunrise ? (
        <View style={styles.bellPlaceholder}>
          <Ionicons name="sunny-outline" size={16} color={colors.textMuted} style={{ opacity: 0.45 }} />
        </View>
      ) : (
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => onToggleNotification?.(prayerKey)}
          style={[
            styles.bellBtn,
            {
              backgroundColor:
                isNotificationEnabled && notificationsMasterEnabled
                  ? isDark
                    ? 'rgba(16,185,129,0.22)'
                    : '#E2F3EA'
                  : 'transparent',
            },
          ]}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons
            name={
              isNotificationEnabled && notificationsMasterEnabled
                ? 'notifications'
                : 'notifications-off-outline'
            }
            size={18}
            color={
              isNotificationEnabled && notificationsMasterEnabled
                ? colors.primaryLight
                : colors.textMuted
            }
          />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    paddingVertical: 13,
    paddingHorizontal: 14,
    marginBottom: 10,
    elevation: 2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  checkCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1.4,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  info: {
    flex: 1,
    paddingRight: 8,
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  name: {
    fontSize: 16,
  },
  nextBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  nextBadgeText: {
    color: '#0B1F19',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  prayedBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  prayedBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  time: {
    fontSize: 18.5,
    fontVariant: ['tabular-nums'],
    marginRight: 8,
  },
  bellBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellPlaceholder: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
