import React, { useEffect, useState } from 'react';
import {
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { openBatteryOptimizationSettings } from '../services/notifications';
import { readJSON, STORAGE_KEYS, writeJSON } from '../services/storage';
import { useTheme } from '../theme/ThemeContext';

export const OnboardingPermissionModal: React.FC = () => {
  const { colors, isDark } = useTheme();
  const { settings, enableNotifications } = useApp();

  const [visible, setVisible] = useState(false);
  const [notifGranted, setNotifGranted] = useState(false);
  const [batteryOpened, setBatteryOpened] = useState(false);
  const [requesting, setRequesting] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let mounted = true;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    void readJSON<boolean>(STORAGE_KEYS.PERMISSIONS_ONBOARDED, false).then(async (done) => {
      if (!mounted || done) return;
      try {
        const perm = await Notifications.getPermissionsAsync();
        if (mounted) {
          const granted = Boolean(perm.granted);
          setNotifGranted(granted);
          if (granted && !settings.notificationsEnabled) {
            void enableNotifications(true);
          }
        }
      } catch {
        // Leave default false if check fails
      }
      timerId = setTimeout(() => {
        if (mounted) setVisible(true);
      }, 1150);
    });

    return () => {
      mounted = false;
      if (timerId) clearTimeout(timerId);
    };
  }, []);

  const finishOnboarding = () => {
    void Haptics.selectionAsync();
    void writeJSON(STORAGE_KEYS.PERMISSIONS_ONBOARDED, true);
    setVisible(false);
  };

  const handleOpenBattery = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setBatteryOpened(true);
    void openBatteryOptimizationSettings();
  };

  const handleRequestNotif = async () => {
    setRequesting(true);
    const ok = await enableNotifications(true);
    setRequesting(false);
    if (ok) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setNotifGranted(true);
      if (Platform.OS !== 'android') {
        finishOnboarding();
      }
    }
  };

  const handlePrimaryPress = () => {
    if (!notifGranted) {
      void handleRequestNotif();
    } else if (Platform.OS === 'android' && !batteryOpened) {
      handleOpenBattery();
    } else {
      finishOnboarding();
    }
  };

  const primaryLabel = !notifGranted
    ? requesting
      ? 'So‘ralmoqda...'
      : 'Ruxsat berish'
    : Platform.OS === 'android' && !batteryOpened
      ? 'Batareyani sozlash'
      : 'Tayyor, boshlash';

  const secondaryLabel = notifGranted && !batteryOpened ? 'O‘tkazib yuborish' : 'Keyinroq';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={finishOnboarding}
    >
      <View
        style={[
          styles.backdrop,
          { backgroundColor: isDark ? 'rgba(0, 0, 0, 0.78)' : 'rgba(15, 23, 42, 0.56)' },
        ]}
      >
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.gold,
            },
          ]}
        >
          {/* Top Icon Badge */}
          <View
            style={[
              styles.badge,
              { backgroundColor: colors.goldSoft, borderColor: colors.gold },
            ]}
          >
            <Ionicons name="notifications" size={26} color={colors.gold} />
          </View>

          <Text style={[styles.title, { color: colors.text }]}>
            Ruxsatlarni sozlash
          </Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Namoz vaqtlari va Tahajjud uyg‘otgichi tunda ham aniq chalishi uchun
          </Text>

          {/* Row 1: Notifications */}
          <View
            style={[
              styles.permRow,
              { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
            ]}
          >
            <View
              style={[
                styles.rowIcon,
                {
                  backgroundColor: notifGranted
                    ? 'rgba(52, 211, 153, 0.16)'
                    : colors.goldSoft,
                },
              ]}
            >
              <Ionicons
                name={notifGranted ? 'checkmark-circle' : 'notifications-outline'}
                size={20}
                color={notifGranted ? '#34D399' : colors.gold}
              />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                Bildirishnoma va budilnik
              </Text>
              <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                {notifGranted
                  ? 'Ruxsat berilgan'
                  : 'Azon va Tahajjud eslatmalari uchun'}
              </Text>
            </View>
            {notifGranted && (
              <Ionicons name="checkmark" size={18} color="#34D399" />
            )}
          </View>

          {/* Row 2: Android Battery Optimization */}
          {Platform.OS === 'android' && (
            <View
              style={[
                styles.permRow,
                { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
              ]}
            >
              <View
                style={[
                  styles.rowIcon,
                  {
                    backgroundColor: batteryOpened
                      ? 'rgba(52, 211, 153, 0.16)'
                      : colors.goldSoft,
                  },
                ]}
              >
                <Ionicons
                  name={batteryOpened ? 'checkmark-circle' : 'battery-charging-outline'}
                  size={20}
                  color={batteryOpened ? '#34D399' : colors.gold}
                />
              </View>
              <View style={styles.rowTextWrap}>
                <Text style={[styles.rowTitle, { color: colors.text }]}>
                  Tungi fonda ishlash
                </Text>
                <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                  {batteryOpened
                    ? 'Sozlama ochildi'
                    : 'Mavqit uchun «Cheklanmagan» ni tanlang'}
                </Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleOpenBattery}
                style={[
                  styles.pillBtn,
                  {
                    backgroundColor: batteryOpened ? colors.surface : colors.goldSoft,
                    borderColor: batteryOpened ? colors.border : colors.gold,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.pillBtnText,
                    { color: batteryOpened ? colors.textMuted : colors.goldText },
                  ]}
                >
                  Sozlash
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Primary CTA */}
          <TouchableOpacity
            activeOpacity={0.85}
            disabled={requesting}
            onPress={handlePrimaryPress}
            style={[
              styles.primaryBtn,
              { backgroundColor: colors.primary, borderColor: colors.gold },
            ]}
          >
            <Text style={[styles.primaryBtnText, { color: colors.primaryText }]}>
              {primaryLabel}
            </Text>
          </TouchableOpacity>

          {/* Secondary Dismiss */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={finishOnboarding}
            style={styles.dismissBtn}
          >
            <Text style={[styles.dismissText, { color: colors.textMuted }]}>
              {secondaryLabel}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 14,
    alignItems: 'center',
    elevation: 18,
    shadowColor: '#000000',
    shadowOpacity: 0.35,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
  },
  badge: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 5,
    marginBottom: 16,
    paddingHorizontal: 6,
  },
  permRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 10,
    marginBottom: 10,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTextWrap: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  rowSub: {
    fontSize: 11.5,
    marginTop: 1,
  },
  pillBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  pillBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  primaryBtn: {
    width: '100%',
    borderRadius: 13,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  primaryBtnText: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  dismissBtn: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    marginTop: 2,
  },
  dismissText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
