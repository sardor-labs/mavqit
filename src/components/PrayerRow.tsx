import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { PRAYER_NAMES_UZ, PRAYER_SUBTITLES_UZ } from '../data/islamicDates';
import { useTheme } from '../theme/ThemeContext';
import { NotifiablePrayerKey, PrayerCheckStatus, PrayerKey } from '../types';

interface PrayerRowProps {
  prayerKey: PrayerKey;
  time: string;
  isNext: boolean;
  isPassed: boolean;
  isPrayed?: boolean;
  prayerStatus?: PrayerCheckStatus;
  onTogglePrayed?: (key: NotifiablePrayerKey) => void;
  isNotificationEnabled?: boolean;
  notificationsMasterEnabled?: boolean;
  onToggleNotification?: (key: NotifiablePrayerKey) => void;
  school?: 1 | 0;
  isFastingDay?: boolean;
}

export const PrayerRow: React.FC<PrayerRowProps> = React.memo(({
  prayerKey,
  time,
  isNext,
  isPassed,
  isPrayed = false,
  prayerStatus,
  onTogglePrayed,
  isNotificationEnabled = false,
  notificationsMasterEnabled = false,
  onToggleNotification,
  school = 1,
  isFastingDay = false,
}) => {
  const { colors, isDark } = useTheme();
  const isSunrise = prayerKey === 'Sunrise';
  const resolvedStatus: PrayerCheckStatus =
    prayerStatus !== undefined ? prayerStatus : isPrayed ? 'yes' : null;
  const isYes = resolvedStatus === 'yes';
  const isNo = resolvedStatus === 'no';
  const subtitle =
    prayerKey === 'Asr'
      ? school === 1
        ? 'Hanafiy'
        : 'Shafi‘iy'
      : prayerKey === 'Fajr'
      ? isFastingDay
        ? 'Saharlik tugashi · Tong'
        : 'Tonggi farz namoz'
      : prayerKey === 'Maghrib'
      ? isFastingDay
        ? 'Iftor · Quyosh botishi'
        : 'Quyosh botishi'
      : PRAYER_SUBTITLES_UZ[prayerKey];

  const rowBg = isNext
    ? isDark
      ? 'rgba(229, 185, 76, 0.12)'
      : '#FDF5DE'
    : colors.surface;

  const rowBorder = isNext
    ? colors.gold
    : isYes && !isSunrise
    ? isDark
      ? 'rgba(52, 211, 153, 0.35)'
      : '#86EFAC'
    : isNo && !isSunrise
    ? 'rgba(245, 158, 11, 0.45)'
    : colors.border;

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
          borderWidth: isNext ? 1.4 : 1,
          opacity: isPassed && !isNext && !isYes && !isNo ? 0.62 : 1,
        },
      ]}
    >
      {/* Left Interactive Check Dot / Icon */}
      {isSunrise ? (
        <View style={[styles.dotWrap, { backgroundColor: colors.goldSoft }]}>
          <Ionicons name="sunny-outline" size={16} color={colors.gold} />
        </View>
      ) : (
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={handleToggleCheck}
          hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
          style={[
            styles.dotWrap,
            {
              backgroundColor: isYes
                ? '#34D399'
                : isNo
                ? '#F59E0B'
                : isNext
                ? colors.gold
                : isDark
                ? 'rgba(255,255,255,0.06)'
                : colors.surfaceAlt,
              borderColor: isYes
                ? '#34D399'
                : isNo
                ? '#F59E0B'
                : isNext
                ? colors.gold
                : colors.border,
              borderWidth: isYes || isNo || isNext ? 0 : 1,
            },
          ]}
        >
          {isYes ? (
            <Ionicons name="checkmark" size={15} color="#050507" />
          ) : isNo ? (
            <Ionicons name="close" size={15} color="#050507" />
          ) : isNext ? (
            <View style={styles.activeInnerDot} />
          ) : (
            <View style={[styles.emptyInnerDot, { backgroundColor: colors.textMuted }]} />
          )}
        </TouchableOpacity>
      )}

      {/* Name + subtitle */}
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
                color: isNext ? (isDark ? '#FFFBEB' : colors.text) : colors.text,
                fontWeight: isNext ? '800' : '600',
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
          {!isNext && isYes && !isSunrise && (
            <Text style={styles.prayedText}>✓</Text>
          )}
          {!isNext && isNo && !isSunrise && (
            <View style={styles.qazoPill}>
              <Text style={styles.qazoPillText}>Qazo</Text>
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
            color: isNext ? colors.goldText : colors.text,
            fontWeight: isNext ? '800' : '700',
          },
        ]}
      >
        {time || '--:--'}
      </Text>

      {/* Notification Bell */}
      {isSunrise ? (
        <View style={styles.bellPlaceholder} />
      ) : (
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => onToggleNotification?.(prayerKey)}
          style={styles.bellBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons
            name={
              isNotificationEnabled && notificationsMasterEnabled
                ? 'notifications'
                : 'notifications-off-outline'
            }
            size={17}
            color={
              isNotificationEnabled && notificationsMasterEnabled
                ? colors.gold
                : colors.textMuted
            }
          />
        </TouchableOpacity>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 8,
  },
  dotWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  activeInnerDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: '#050507',
  },
  emptyInnerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    opacity: 0.5,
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
    fontSize: 15.5,
  },
  nextBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 5,
  },
  nextBadgeText: {
    color: '#050507',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  prayedText: {
    color: '#34D399',
    fontSize: 13,
    fontWeight: '800',
  },
  qazoPill: {
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.5)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 5,
  },
  qazoPillText: {
    color: '#F59E0B',
    fontSize: 9.5,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 11.5,
    marginTop: 1,
  },
  time: {
    fontSize: 17.5,
    fontVariant: ['tabular-nums'],
    marginRight: 8,
  },
  bellBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellPlaceholder: {
    width: 32,
    height: 32,
  },
});
