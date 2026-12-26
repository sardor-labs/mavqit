import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PRAYER_NAMES_UZ, PRAYER_SUBTITLES_UZ } from '../data/islamicDates';
import { useTheme } from '../theme/ThemeContext';
import { NotifiablePrayerKey, PrayerKey } from '../types';

interface PrayerRowProps {
  prayerKey: PrayerKey;
  time: string;
  isNext: boolean;
  isPassed: boolean;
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
      ? '#0D382B'
      : '#E6F4EC'
    : colors.surface;

  const rowBorder = isNext ? colors.gold : colors.border;

  const iconBg = isNext
    ? colors.primary
    : isDark
    ? '#14332A'
    : '#EFF6F2';

  const iconColor = isNext
    ? '#FFFFFF'
    : isSunrise
    ? colors.gold
    : isPassed
    ? colors.textMuted
    : colors.primary;

  return (
    <View
      style={[
        styles.row,
        {
          backgroundColor: rowBg,
          borderColor: rowBorder,
          borderWidth: isNext ? 1.6 : 1,
          opacity: isPassed && !isNext ? 0.72 : 1,
        },
      ]}
    >
      <View style={[styles.iconWrap, { backgroundColor: iconBg }]}>
        <Ionicons name={PRAYER_ICONS[prayerKey]} size={20} color={iconColor} />
      </View>

      <View style={styles.info}>
        <View style={styles.nameLine}>
          <Text
            style={[
              styles.name,
              {
                color: isNext ? (isDark ? '#ECFDF5' : colors.primaryDark) : colors.text,
                fontWeight: isNext ? '700' : '600',
              },
            ]}
          >
            {PRAYER_NAMES_UZ[prayerKey]}
          </Text>
          {isNext && (
            <View style={[styles.nextBadge, { backgroundColor: colors.gold }]}>
              <Text style={styles.nextBadgeText}>Keyingi</Text>
            </View>
          )}
        </View>
        <Text style={[styles.subtitle, { color: colors.textMuted }]} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>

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

      {isSunrise ? (
        <View style={styles.bellPlaceholder}>
          <Ionicons name="compass-outline" size={18} color={colors.textMuted} style={{ opacity: 0.45 }} />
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
                    ? '#174A3B'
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
            size={19}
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
    borderRadius: 16,
    paddingVertical: 13,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 13,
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
    gap: 8,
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
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  time: {
    fontSize: 18,
    fontVariant: ['tabular-nums'],
    marginRight: 10,
  },
  bellBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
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
