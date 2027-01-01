import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  CALCULATION_METHODS,
  NOTIFIABLE_PRAYERS,
  PRAYER_NAMES_UZ,
} from '../data/islamicDates';
import { SettingsModalView, useApp } from '../context/AppContext';
import {
  ADHAN_SOUNDS,
  adhanPlayer,
  PreviewSoundKey,
  previewVibration,
} from '../services/adhanPlayer';
import {
  openAppNotificationSettings,
  requestNotificationPermission,
  sendClosedScreenAlarmTest,
  sendTestNotification,
} from '../services/notifications';
import { checkUpdateManually, getOtaMeta } from '../services/otaUpdates';
import { getTahajjudInfo } from '../services/prayerApi';
import { useTheme } from '../theme/ThemeContext';
import {
  AdhanSoundKey,
  PrayerAlertMode,
  PreReminderMinutes,
  TahajjudReminderOffset,
  TahajjudSoundKey,
} from '../types';

interface SettingsModalProps {
  visible: boolean;
  onClose: () => void;
}

const SHORT_ADHAN_LABELS: Record<AdhanSoundKey, { title: string; sub: string }> = {
  modern: { title: 'Zamonaviy', sub: 'Asosiy' },
  makkah: { title: 'Makka', sub: 'Haram' },
  madinah: { title: 'Madina', sub: 'Nabaviy' },
};

const PRAYER_SOUND_OPTIONS: Array<{ key: PrayerAlertMode; label: string }> = [
  { key: 'adhan', label: 'Azon' },
  { key: 'drop', label: 'Klassik' },
  { key: 'chime', label: 'Ksilofon' },
  { key: 'soft', label: 'Yorqin' },
];

const FAJR_SOUND_OPTIONS: Array<{ key: PrayerAlertMode; label: string }> = [
  { key: 'alarm', label: 'Budilnik' },
  ...PRAYER_SOUND_OPTIONS,
];

const PRE_REMINDER_OPTIONS: Array<{ val: PreReminderMinutes; label: string }> = [
  { val: 0, label: 'Yo‘q' },
  { val: 5, label: '5 daq' },
  { val: 10, label: '10 daq' },
  { val: 15, label: '15 daq' },
  { val: 30, label: '30 daq' },
];

const TAHAJJUD_OFFSETS: Array<{ val: TahajjudReminderOffset; label: string }> = [
  { val: 0, label: 'Boshlanishi' },
  { val: 30, label: '30 daq' },
  { val: 45, label: '45 daq' },
  { val: 60, label: '60 daq' },
];

const TAHAJJUD_SOUNDS: Array<{ key: TahajjudSoundKey; label: string }> = [
  { key: 'alarm', label: 'Budilnik' },
  { key: 'adhan', label: 'Azon' },
  { key: 'chime', label: 'Ksilofon' },
  { key: 'vibrate', label: 'Tebr.' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({ visible, onClose }) => {
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? StatusBar.currentHeight ?? 36 : 0
  );
  const { colors, isDark, setThemeMode } = useTheme();
  const {
    city,
    settings,
    todayTimes,
    tomorrowTimes,
    updateSettings,
    enableNotifications,
    toggleTahajjudReminder,
    nextAlarmSummary,
    settingsInitialView,
  } = useApp();

  const [view, setView] = useState<SettingsModalView>('main');
  const [playingKey, setPlayingKey] = useState<PreviewSoundKey | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [methodsExpanded, setMethodsExpanded] = useState(false);
  const [timePickerOpen, setTimePickerOpen] = useState(false);
  const [pickHour, setPickHour] = useState(3);
  const [pickMinute, setPickMinute] = useState(0);
  const otaMeta = getOtaMeta();

  const selectedMethod =
    CALCULATION_METHODS.find((m) => m.id === settings.method) ?? CALCULATION_METHODS[0];

  const tahajjudInfo = useMemo(
    () => getTahajjudInfo(todayTimes, tomorrowTimes),
    [todayTimes, tomorrowTimes]
  );

  useEffect(() => {
    if (visible) {
      setView(settingsInitialView);
    } else {
      adhanPlayer.stop();
      setMethodsExpanded(false);
      setTimePickerOpen(false);
    }
  }, [visible, settingsInitialView]);

  useEffect(() => {
    return adhanPlayer.subscribe(({ playing, key }) => {
      setPlayingKey(playing ? key : null);
    });
  }, []);

  const handleCheckUpdate = async () => {
    setCheckingUpdate(true);
    const res = await checkUpdateManually();
    setCheckingUpdate(false);
    if (res.status !== 'updated') {
      Alert.alert('Yangilanish', res.message);
    }
  };

  const handleToggleMasterNotif = async (val: boolean) => {
    const ok = await enableNotifications(val);
    if (!ok && val) {
      Alert.alert(
        'Ruxsat kerak',
        "Bildirishnomalar yuborish uchun telefon sozlamalaridan ruxsat bering."
      );
    }
  };

  const switchView = (next: SettingsModalView) => {
    adhanPlayer.stop();
    setView(next);
  };

  const handleSelectAdhanSound = (key: AdhanSoundKey) => {
    updateSettings({ adhanSound: key });
    void adhanPlayer.play(key);
  };

  const handlePreviewAlertMode = (mode: PrayerAlertMode) => {
    if (mode === 'alarm') {
      void adhanPlayer.play('alarm');
    } else if (mode === 'adhan') {
      void adhanPlayer.play(settings.adhanSound);
    } else if (mode === 'drop') {
      void adhanPlayer.play('drop');
    } else if (mode === 'chime') {
      void adhanPlayer.play('chime');
    } else if (mode === 'soft') {
      void adhanPlayer.play('soft');
    } else if (mode === 'vibrate') {
      previewVibration();
    } else {
      adhanPlayer.stop();
    }
  };

  const handleSelectTahajjudSound = (key: TahajjudSoundKey) => {
    updateSettings({ tahajjudSound: key });
    if (key === 'alarm') {
      void adhanPlayer.play('alarm');
    } else if (key === 'adhan') {
      void adhanPlayer.play(settings.adhanSound);
    } else if (key === 'chime') {
      void adhanPlayer.play('chime');
    } else {
      previewVibration();
    }
  };

  const ensureNotifThenUpdate = async (partial: Parameters<typeof updateSettings>[0]) => {
    if (!settings.notificationsEnabled) {
      const ok = await enableNotifications(true);
      if (!ok) {
        Alert.alert('Ruxsat kerak', 'Avval bildirishnoma ruxsatini yoqing.');
        return;
      }
    }
    updateSettings(partial);
  };

  const handleToggleTahajjudPicker = () => {
    if (!timePickerOpen) {
      const seed = settings.tahajjudCustomTime ?? tahajjudInfo?.start ?? '03:00';
      const [h, m] = seed.split(':').map((n) => parseInt(n, 10) || 0);
      setPickHour(((h % 24) + 24) % 24);
      setPickMinute(((m % 60) + 60) % 60);
    }
    void Haptics.selectionAsync();
    setTimePickerOpen((v) => !v);
  };

  const stepHour = (delta: number) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPickHour((h) => (h + delta + 24) % 24);
  };

  const stepMinute = (delta: number) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPickMinute((m) => (m + delta + 60) % 60);
  };

  const handleSaveTahajjudTime = async () => {
    const formatted = `${String(pickHour).padStart(2, '0')}:${String(pickMinute).padStart(2, '0')}`;
    await ensureNotifThenUpdate({
      tahajjudCustomTime: formatted,
      tahajjudReminderEnabled: true,
    });
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTimePickerOpen(false);
  };

  const handleClearTahajjudCustomTime = () => {
    updateSettings({ tahajjudCustomTime: null });
    void Haptics.selectionAsync();
    setTimePickerOpen(false);
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View
        style={[
          styles.root,
          {
            backgroundColor: colors.bg,
            paddingTop: topInset + 8,
            paddingBottom: Math.max(insets.bottom, 20),
          },
        ]}
      >
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          {view === 'notifications' ? (
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => switchView('main')}
              style={styles.backBtn}
            >
              <Ionicons name="chevron-back" size={20} color={colors.gold} />
              <Text style={[styles.backText, { color: colors.goldText }]}>Orqaga</Text>
            </TouchableOpacity>
          ) : (
            <View style={{ width: 64 }} />
          )}

          <Text style={[styles.title, { color: colors.text }]}>
            {view === 'notifications' ? 'Bildirishnomalar' : 'Sozlamalar'}
          </Text>

          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>

        {view === 'main' ? (
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            {/* 2x2 Quick Bento Grid */}
            <View style={styles.bentoGrid}>
              <TouchableOpacity
                activeOpacity={0.82}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setThemeMode(isDark ? 'light' : 'dark');
                }}
                style={[
                  styles.bentoTile,
                  {
                    backgroundColor: isDark ? 'rgba(52, 211, 153, 0.14)' : 'rgba(6, 95, 70, 0.08)',
                    borderColor: isDark ? 'rgba(153, 246, 228, 0.35)' : 'rgba(6, 95, 70, 0.25)',
                  },
                ]}
              >
                <Ionicons
                  name={isDark ? 'moon' : 'sunny'}
                  size={20}
                  color={isDark ? '#99F6E4' : '#065F46'}
                />
                <Text style={[styles.bentoTitle, { color: colors.text }]}>Ko‘rinish</Text>
                <Text style={[styles.bentoVal, { color: isDark ? '#99F6E4' : '#065F46' }]}>
                  {isDark ? 'Tungi' : 'Kunduzgi'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.82}
                onPress={() => {
                  void Haptics.selectionAsync();
                  updateSettings({ school: settings.school === 1 ? 0 : 1 });
                }}
                style={[
                  styles.bentoTile,
                  {
                    backgroundColor: isDark ? 'rgba(52, 211, 153, 0.14)' : 'rgba(6, 95, 70, 0.08)',
                    borderColor: isDark ? 'rgba(153, 246, 228, 0.35)' : 'rgba(6, 95, 70, 0.25)',
                  },
                ]}
              >
                <Ionicons
                  name="compass-outline"
                  size={20}
                  color={isDark ? '#99F6E4' : '#065F46'}
                />
                <Text style={[styles.bentoTitle, { color: colors.text }]}>Mazhab</Text>
                <Text style={[styles.bentoVal, { color: isDark ? '#99F6E4' : '#065F46' }]}>
                  {settings.school === 1 ? 'Hanafiy' : 'Shafi‘iy'}
                </Text>
              </TouchableOpacity>

              {Platform.OS === 'android' ? (
                <TouchableOpacity
                  activeOpacity={0.82}
                  onPress={() => {
                    void (async () => {
                      const next = !settings.livePrayerBarEnabled;
                      if (next) {
                        const ok = await requestNotificationPermission();
                        if (!ok) {
                          Alert.alert(
                            'Ruxsat kerak',
                            'Ekranda ko‘rsatish uchun bildirishnoma ruxsatini yoqing.'
                          );
                          return;
                        }
                      }
                      void Haptics.selectionAsync();
                      updateSettings({ livePrayerBarEnabled: next });
                    })();
                  }}
                  style={[
                    styles.bentoTile,
                    {
                      backgroundColor: settings.livePrayerBarEnabled
                        ? isDark
                          ? 'rgba(52, 211, 153, 0.14)'
                          : 'rgba(6, 95, 70, 0.08)'
                        : colors.surface,
                      borderColor: settings.livePrayerBarEnabled
                        ? isDark
                          ? 'rgba(153, 246, 228, 0.35)'
                          : 'rgba(6, 95, 70, 0.25)'
                        : colors.border,
                    },
                  ]}
                >
                  <Ionicons
                    name={settings.livePrayerBarEnabled ? 'radio' : 'radio-outline'}
                    size={20}
                    color={
                      settings.livePrayerBarEnabled
                        ? isDark
                          ? '#99F6E4'
                          : '#065F46'
                        : colors.textMuted
                    }
                  />
                  <Text style={[styles.bentoTitle, { color: colors.text }]}>Ekranda ko‘rsatish</Text>
                  <Text
                    style={[
                      styles.bentoVal,
                      {
                        color: settings.livePrayerBarEnabled
                          ? isDark
                            ? '#99F6E4'
                            : '#065F46'
                          : colors.textMuted,
                      },
                    ]}
                  >
                    {settings.livePrayerBarEnabled ? 'Yoqilgan' : 'O‘chiq'}
                  </Text>
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity
                activeOpacity={0.82}
                onPress={() => {
                  void Haptics.selectionAsync();
                  void handleToggleMasterNotif(!settings.notificationsEnabled);
                }}
                style={[
                  styles.bentoTile,
                  {
                    backgroundColor: settings.notificationsEnabled
                      ? isDark
                        ? 'rgba(52, 211, 153, 0.14)'
                        : 'rgba(6, 95, 70, 0.08)'
                      : colors.surface,
                    borderColor: settings.notificationsEnabled
                      ? isDark
                        ? 'rgba(153, 246, 228, 0.35)'
                        : 'rgba(6, 95, 70, 0.25)'
                      : colors.border,
                  },
                ]}
              >
                <Ionicons
                  name={
                    settings.notificationsEnabled
                      ? 'notifications'
                      : 'notifications-off-outline'
                  }
                  size={20}
                  color={
                    settings.notificationsEnabled
                      ? isDark
                        ? '#99F6E4'
                        : '#065F46'
                      : colors.textMuted
                  }
                />
                <Text style={[styles.bentoTitle, { color: colors.text }]}>Eslatmalar</Text>
                <Text
                  style={[
                    styles.bentoVal,
                    {
                      color: settings.notificationsEnabled
                        ? isDark
                          ? '#99F6E4'
                          : '#065F46'
                        : colors.textMuted,
                    },
                  ]}
                >
                  {settings.notificationsEnabled ? 'Faol' : 'O‘chiq'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Compact Notification Center Bento Card */}
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => switchView('notifications')}
              style={[
                styles.card,
                styles.bentoActionCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: isDark ? 'rgba(153, 246, 228, 0.20)' : colors.border,
                  marginTop: 12,
                },
              ]}
            >
              <View style={styles.rowLeft}>
                <View style={[styles.iconBox, { backgroundColor: colors.goldSoft }]}>
                  <Ionicons name="options-outline" size={18} color={colors.gold} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowTitle, { color: colors.text }]}>
                    Bildirishnoma markazi
                  </Text>
                  <Text style={[styles.rowSub, { color: colors.textMuted }]} numberOfLines={1}>
                    Azon, Bomdod uyg‘otgichi va Tahajjud
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={19} color={colors.gold} />
            </TouchableOpacity>

            {/* Azon Sound Compact Card */}
            <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>Azon ovozi</Text>
            <View
              style={[
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: isDark ? 'rgba(153, 246, 228, 0.20)' : colors.border,
                },
              ]}
            >
              <View style={styles.soundGrid}>
                {ADHAN_SOUNDS.map((sound) => {
                  const isSelected = settings.adhanSound === sound.key;
                  const isPlayingThis = playingKey === sound.key;
                  const short = SHORT_ADHAN_LABELS[sound.key];
                  return (
                    <TouchableOpacity
                      key={sound.key}
                      activeOpacity={0.8}
                      onPress={() => handleSelectAdhanSound(sound.key)}
                      style={[
                        styles.soundPill,
                        {
                          backgroundColor: isSelected
                            ? isDark
                              ? 'rgba(52, 211, 153, 0.18)'
                              : colors.primary
                            : colors.surfaceAlt,
                          borderColor: isSelected
                            ? isDark
                              ? 'rgba(153, 246, 228, 0.45)'
                              : colors.gold
                            : colors.border,
                        },
                      ]}
                    >
                      <View style={styles.soundPillTitleRow}>
                        <Text
                          style={[
                            styles.soundPillTitle,
                            {
                              color: isSelected
                                ? isDark
                                  ? '#99F6E4'
                                  : colors.primaryText
                                : colors.text,
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {short.title}
                        </Text>
                        {isPlayingThis && (
                          <Ionicons
                            name="volume-high"
                            size={13}
                            color={isSelected ? (isDark ? '#99F6E4' : colors.primaryText) : colors.gold}
                          />
                        )}
                      </View>
                      <Text
                        style={[
                          styles.soundPillSub,
                          {
                            color: isSelected
                              ? isDark
                                ? 'rgba(153, 246, 228, 0.78)'
                                : colors.primaryText
                              : colors.textMuted,
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {short.sub}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {playingKey ? (
                <TouchableOpacity
                  activeOpacity={0.82}
                  onPress={() => adhanPlayer.stop()}
                  style={[
                    styles.previewFullBtn,
                    { backgroundColor: colors.danger, borderColor: colors.danger },
                  ]}
                >
                  <Ionicons name="stop" size={14} color="#FFFFFF" />
                  <Text style={[styles.previewFullBtnText, { color: '#FFFFFF' }]}>
                    To‘xtatish
                  </Text>
                </TouchableOpacity>
              ) : (
                <Text style={[styles.tapHint, { color: colors.textMuted }]}>
                  Eshitib ko‘rish uchun variant ustiga bosing
                </Text>
              )}
            </View>

            {/* Calculation Method (Collapsible) */}
            <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
              Hisoblash usuli
            </Text>
            <View
              style={[
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: isDark ? 'rgba(153, 246, 228, 0.20)' : colors.border,
                },
              ]}
            >
              <TouchableOpacity
                activeOpacity={0.78}
                onPress={() => setMethodsExpanded((v) => !v)}
                style={styles.methodHeaderRow}
              >
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={[styles.rowTitle, { color: colors.goldText }]} numberOfLines={1}>
                    {selectedMethod.name}
                  </Text>
                  <Text style={[styles.rowSub, { color: colors.textMuted }]} numberOfLines={1}>
                    {selectedMethod.description}
                  </Text>
                </View>
                <Ionicons
                  name={methodsExpanded ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color={colors.gold}
                />
              </TouchableOpacity>

              {methodsExpanded &&
                CALCULATION_METHODS.map((m) => {
                  const active = settings.method === m.id;
                  return (
                    <View key={m.id}>
                      <View style={[styles.divider, { backgroundColor: colors.border }]} />
                      <TouchableOpacity
                        style={styles.methodRow}
                        onPress={() => {
                          updateSettings({ method: m.id });
                          setMethodsExpanded(false);
                        }}
                      >
                        <View style={{ flex: 1, paddingRight: 10 }}>
                          <Text
                            style={[
                              styles.rowTitle,
                              { color: active ? colors.primaryLight : colors.text },
                            ]}
                          >
                            {m.name}
                          </Text>
                          <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                            {m.description}
                          </Text>
                        </View>
                        <Ionicons
                          name={active ? 'checkmark-circle' : 'ellipse-outline'}
                          size={20}
                          color={active ? colors.primaryLight : colors.textMuted}
                        />
                      </TouchableOpacity>
                    </View>
                  );
                })}
            </View>

            {/* Compact Single-Row Version & OTA */}
            <View
              style={[
                styles.card,
                styles.otaCompactRow,
                {
                  backgroundColor: colors.surface,
                  borderColor: isDark ? 'rgba(153, 246, 228, 0.20)' : colors.border,
                  marginTop: 12,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: colors.text }]}>
                  Mavqit
                </Text>
                <Text style={[styles.rowSub, { color: colors.textMuted }]} numberOfLines={1}>
                  Versiya {otaMeta.version}
                </Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.78}
                onPress={handleCheckUpdate}
                disabled={checkingUpdate}
                style={[
                  styles.otaCheckPill,
                  { backgroundColor: colors.goldSoft, borderColor: colors.gold },
                ]}
              >
                <Ionicons name="refresh-outline" size={14} color={colors.goldText} />
                <Text style={[styles.otaCheckPillText, { color: colors.goldText }]}>
                  {checkingUpdate ? 'Tekshirilmoqda...' : 'Yangilash'}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={[styles.footerNote, { color: colors.textMuted }]}>
              O‘zbekiston shaharlari uchun namoz vaqtlari rasmiy O‘MI (Islom.uz) taqvimi asosida
              ko‘rsatiladi.
            </Text>
          </ScrollView>
        ) : (
          /* Rich Notification Center */
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            {/* Contextual Stop Banner while previewing any sound */}
            {playingKey && (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => adhanPlayer.stop()}
                style={[
                  styles.playingBanner,
                  { backgroundColor: colors.danger, borderColor: colors.danger },
                ]}
              >
                <Ionicons name="volume-high" size={16} color="#FFFFFF" />
                <Text style={styles.playingBannerText}>Ovoz chalinmoqda · To‘xtatish</Text>
                <Ionicons name="stop" size={15} color="#FFFFFF" />
              </TouchableOpacity>
            )}

            {/* Master Switch & Test */}
            <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>Umumiy holat</Text>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.rowBetween}>
                <View style={styles.rowLeft}>
                  <View style={[styles.iconBox, { backgroundColor: colors.goldSoft }]}>
                    <Ionicons
                      name={settings.notificationsEnabled ? 'notifications' : 'notifications-off-outline'}
                      size={18}
                      color={colors.gold}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: colors.text }]}>
                      Bildirishnomalar
                    </Text>
                    <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                      {settings.notificationsEnabled ? 'Faol' : 'O‘chirilgan'}
                    </Text>
                    {settings.notificationsEnabled && nextAlarmSummary ? (
                      <Text
                        style={[styles.nextAlarmText, { color: colors.goldText }]}
                        numberOfLines={1}
                      >
                        {nextAlarmSummary}
                      </Text>
                    ) : null}
                  </View>
                </View>
                <Switch
                  value={settings.notificationsEnabled}
                  onValueChange={handleToggleMasterNotif}
                  trackColor={{ false: colors.border, true: colors.primaryLight }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <View style={styles.notifActionRow}>
                <TouchableOpacity
                  activeOpacity={0.82}
                  onPress={() => {
                    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    void sendTestNotification(city.uzName).then((ok) => {
                      if (ok) {
                        Alert.alert(
                          'Tekshiruv yuborildi',
                          '3 soniyada ovozli bildirishnoma keladi. Kelmasa, pastdagi «Tizim sozlamasi» dan Avtoishga tushish va Batareyani yoqing.'
                        );
                      } else {
                        Alert.alert(
                          'Ruxsat kerak',
                          'Avval bildirishnoma ruxsatini yoqing.'
                        );
                      }
                    });
                  }}
                  style={[
                    styles.notifActionBtn,
                    { backgroundColor: colors.goldSoft, borderColor: colors.gold },
                  ]}
                >
                  <Ionicons name="volume-high-outline" size={14} color={colors.goldText} />
                  <Text style={[styles.notifActionText, { color: colors.goldText }]}>
                    Tekshirish (3 son)
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.82}
                  onPress={() => {
                    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    void sendClosedScreenAlarmTest(city.uzName).then((ok) => {
                      if (ok) {
                        Alert.alert(
                          'Uyg‘otgich sinovi',
                          '10 soniya ichida chalinadi — hozir ekranni qulflab sinab ko‘ring.'
                        );
                      } else {
                        Alert.alert(
                          'Ruxsat kerak',
                          'Avval bildirishnoma ruxsatini yoqing.'
                        );
                      }
                    });
                  }}
                  style={[
                    styles.notifActionBtn,
                    { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                  ]}
                >
                  <Ionicons name="alarm-outline" size={14} color={colors.text} />
                  <Text style={[styles.notifActionText, { color: colors.text }]}>
                    O‘chiq ekran (10 son)
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                activeOpacity={0.82}
                onPress={() => {
                  void Haptics.selectionAsync();
                  void openAppNotificationSettings();
                }}
                style={[
                  styles.notifActionBtn,
                  {
                    backgroundColor: colors.surfaceAlt,
                    borderColor: colors.border,
                    marginTop: 8,
                    flex: undefined,
                  },
                ]}
              >
                <Ionicons name="settings-outline" size={14} color={colors.textMuted} />
                <Text style={[styles.notifActionText, { color: colors.textMuted }]}>
                  Tizim sozlamasi (Avtoishga tushish / Batareya)
                </Text>
              </TouchableOpacity>
            </View>

            {/* Per-Prayer Alert Modes */}
            <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
              Har bir namoz uchun rejim
            </Text>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              {NOTIFIABLE_PRAYERS.map((pk, idx) => {
                const enabled = settings.prayerNotifications[pk];
                const activeMode = settings.prayerAlertModes?.[pk] ?? 'adhan';
                return (
                  <View key={pk}>
                    {idx > 0 && <View style={[styles.divider, { backgroundColor: colors.border }]} />}
                    <View style={styles.prayerModeHeader}>
                      <View style={styles.prayerModeTitleWrap}>
                        <Text style={[styles.rowTitle, { color: enabled ? colors.text : colors.textMuted }]}>
                          {PRAYER_NAMES_UZ[pk]}
                        </Text>
                        {todayTimes?.timings[pk] ? (
                          <Text style={[styles.prayerModeTime, { color: colors.textMuted }]}>
                            {todayTimes.timings[pk]}
                          </Text>
                        ) : null}
                      </View>
                      <View style={styles.prayerHeaderRight}>
                        {enabled && (
                          <>
                            <TouchableOpacity
                              activeOpacity={0.78}
                              onPress={() => {
                                updateSettings({
                                  prayerAlertModes: {
                                    ...settings.prayerAlertModes,
                                    [pk]: 'vibrate',
                                  },
                                });
                                handlePreviewAlertMode('vibrate');
                              }}
                              hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                              style={[
                                styles.quickIconPill,
                                {
                                  backgroundColor:
                                    activeMode === 'vibrate'
                                      ? colors.primary
                                      : colors.surfaceAlt,
                                  borderColor:
                                    activeMode === 'vibrate'
                                      ? colors.gold
                                      : colors.border,
                                },
                              ]}
                            >
                              <Ionicons
                                name="phone-portrait-outline"
                                size={13}
                                color={
                                  activeMode === 'vibrate'
                                    ? colors.primaryText
                                    : colors.textMuted
                                }
                              />
                            </TouchableOpacity>
                            <TouchableOpacity
                              activeOpacity={0.78}
                              onPress={() => {
                                updateSettings({
                                  prayerAlertModes: {
                                    ...settings.prayerAlertModes,
                                    [pk]: 'silent',
                                  },
                                });
                                handlePreviewAlertMode('silent');
                              }}
                              hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                              style={[
                                styles.quickIconPill,
                                {
                                  backgroundColor:
                                    activeMode === 'silent'
                                      ? colors.primary
                                      : colors.surfaceAlt,
                                  borderColor:
                                    activeMode === 'silent'
                                      ? colors.gold
                                      : colors.border,
                                },
                              ]}
                            >
                              <Ionicons
                                name="volume-mute-outline"
                                size={13}
                                color={
                                  activeMode === 'silent'
                                    ? colors.primaryText
                                    : colors.textMuted
                                }
                              />
                            </TouchableOpacity>
                          </>
                        )}
                        <TouchableOpacity
                          activeOpacity={0.75}
                          onPress={() =>
                            void ensureNotifThenUpdate({
                              prayerNotifications: {
                                ...settings.prayerNotifications,
                                [pk]: !enabled,
                              },
                            })
                          }
                          style={[
                            styles.bellChip,
                            {
                              backgroundColor: enabled && settings.notificationsEnabled ? colors.goldSoft : colors.surfaceAlt,
                              borderColor: enabled && settings.notificationsEnabled ? colors.gold : colors.border,
                            },
                          ]}
                        >
                          <Ionicons
                            name={enabled && settings.notificationsEnabled ? 'notifications' : 'notifications-off-outline'}
                            size={14}
                            color={enabled && settings.notificationsEnabled ? colors.gold : colors.textMuted}
                          />
                          <Text
                            style={[
                              styles.bellChipText,
                              {
                                color:
                                  enabled && settings.notificationsEnabled
                                    ? colors.goldText
                                    : colors.textMuted,
                              },
                            ]}
                          >
                            {enabled ? 'Yoqilgan' : 'O‘chiq'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>

                    {enabled && (
                      <View style={styles.modeRow}>
                        {(pk === 'Fajr' ? FAJR_SOUND_OPTIONS : PRAYER_SOUND_OPTIONS).map((m) => {
                          const selected = activeMode === m.key;
                          const isPlayingThis =
                            (m.key === 'alarm' && playingKey === 'alarm') ||
                            (m.key === 'adhan' && playingKey === settings.adhanSound) ||
                            (m.key !== 'adhan' && m.key !== 'alarm' && playingKey === m.key);
                          return (
                            <TouchableOpacity
                              key={m.key}
                              activeOpacity={0.8}
                              onPress={() => {
                                updateSettings({
                                  prayerAlertModes: {
                                    ...settings.prayerAlertModes,
                                    [pk]: m.key,
                                  },
                                });
                                handlePreviewAlertMode(m.key);
                              }}
                              style={[
                                styles.modePill,
                                styles.soundChipRow,
                                {
                                  backgroundColor: selected ? colors.primary : colors.surfaceAlt,
                                  borderColor: selected ? colors.gold : colors.border,
                                },
                              ]}
                            >
                              {isPlayingThis && selected && (
                                <Ionicons
                                  name="volume-high"
                                  size={11}
                                  color={colors.primaryText}
                                />
                              )}
                              <Text
                                style={[
                                  styles.modePillText,
                                  { color: selected ? colors.primaryText : colors.textMuted },
                                ]}
                              >
                                {m.label}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    )}
                  </View>
                );
              })}
            </View>

            {/* Pre-Prayer Reminder */}
            <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
              Namozdan oldingi eslatma
            </Text>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.chipRow}>
                {PRE_REMINDER_OPTIONS.map((opt) => {
                  const active = settings.preReminderMinutes === opt.val;
                  return (
                    <TouchableOpacity
                      key={opt.val}
                      onPress={() => updateSettings({ preReminderMinutes: opt.val })}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.primary : colors.surfaceAlt,
                          borderColor: active ? colors.gold : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: active ? colors.primaryText : colors.text },
                        ]}
                        numberOfLines={1}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Tahajjud Reminder */}
            <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
              Tahajjud eslatmasi
            </Text>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.rowBetween}>
                <View style={styles.rowLeft}>
                  <View
                    style={[
                      styles.iconBox,
                      { backgroundColor: isDark ? 'rgba(129, 140, 248, 0.16)' : '#EEF2FF' },
                    ]}
                  >
                    <MaterialCommunityIcons name="moon-waning-crescent" size={18} color="#818CF8" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: colors.text }]}>
                      Tahajjud vaqti
                    </Text>
                    <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                      {tahajjudInfo
                        ? `${tahajjudInfo.start} – ${tahajjudInfo.end} (yarim tun: ${tahajjudInfo.midnight})`
                        : 'Tun oxirgi uchdan biri'}
                    </Text>
                  </View>
                </View>
                <Switch
                  value={settings.tahajjudReminderEnabled}
                  onValueChange={() => void toggleTahajjudReminder()}
                  trackColor={{ false: colors.border, true: '#818CF8' }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={[styles.divider, { backgroundColor: colors.border }]} />

              {/* Single dedicated Time Picker toggle exclusively for Tahajjud */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleToggleTahajjudPicker}
                style={[
                  styles.timePickerBtn,
                  {
                    backgroundColor: settings.tahajjudCustomTime
                      ? colors.goldSoft
                      : colors.surfaceAlt,
                    borderColor:
                      settings.tahajjudCustomTime || timePickerOpen
                        ? colors.gold
                        : colors.border,
                  },
                ]}
              >
                <Ionicons name="time-outline" size={16} color={colors.gold} />
                <Text
                  style={[
                    styles.timePickerBtnText,
                    { color: settings.tahajjudCustomTime ? colors.goldText : colors.text },
                  ]}
                  numberOfLines={1}
                >
                  {settings.tahajjudCustomTime
                    ? `Aniq vaqt: ${settings.tahajjudCustomTime}`
                    : `Aniq vaqt tanlash (Avto: ${tahajjudInfo?.start ?? '--:--'})`}
                </Text>
                <Ionicons
                  name={timePickerOpen ? 'chevron-up' : 'chevron-down'}
                  size={17}
                  color={colors.gold}
                />
              </TouchableOpacity>

              {timePickerOpen && (
                <View
                  style={[
                    styles.pickerPanel,
                    { backgroundColor: colors.bg, borderColor: colors.gold },
                  ]}
                >
                  <Text style={[styles.pickerDisplay, { color: colors.goldText }]}>
                    {String(pickHour).padStart(2, '0')} : {String(pickMinute).padStart(2, '0')}
                  </Text>

                  <View style={styles.pickerControls}>
                    {/* Hour Stepper */}
                    <View style={styles.pickerCol}>
                      <Text style={[styles.pickerColLabel, { color: colors.textMuted }]}>
                        Soat
                      </Text>
                      <View style={styles.stepperRow}>
                        <TouchableOpacity
                          onPress={() => stepHour(-1)}
                          style={[
                            styles.stepBtn,
                            { backgroundColor: colors.surface, borderColor: colors.border },
                          ]}
                        >
                          <Text style={[styles.stepBtnText, { color: colors.text }]}>−</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => stepHour(1)}
                          style={[
                            styles.stepBtn,
                            { backgroundColor: colors.surface, borderColor: colors.border },
                          ]}
                        >
                          <Text style={[styles.stepBtnText, { color: colors.text }]}>+</Text>
                        </TouchableOpacity>
                      </View>
                    </View>

                    {/* Minute Stepper */}
                    <View style={[styles.pickerCol, { flex: 1.5 }]}>
                      <Text style={[styles.pickerColLabel, { color: colors.textMuted }]}>
                        Daqiqa
                      </Text>
                      <View style={styles.stepperRow}>
                        {[-5, -1, 1, 5].map((delta) => (
                          <TouchableOpacity
                            key={delta}
                            onPress={() => stepMinute(delta)}
                            style={[
                              styles.stepBtnSmall,
                              { backgroundColor: colors.surface, borderColor: colors.border },
                            ]}
                          >
                            <Text style={[styles.stepBtnSmallText, { color: colors.text }]}>
                              {delta > 0 ? `+${delta}` : String(delta)}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  </View>

                  <View style={styles.pickerActions}>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={handleClearTahajjudCustomTime}
                      style={[
                        styles.pickerActionBtn,
                        { backgroundColor: colors.surface, borderColor: colors.border },
                      ]}
                    >
                      <Text style={[styles.pickerActionText, { color: colors.textMuted }]}>
                        Avto (oxirgi 1/3)
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      activeOpacity={0.82}
                      onPress={() => void handleSaveTahajjudTime()}
                      style={[
                        styles.pickerActionBtn,
                        { backgroundColor: colors.primary, borderColor: colors.gold },
                      ]}
                    >
                      <Text style={[styles.pickerActionText, { color: colors.primaryText }]}>
                        Saqlash
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {!settings.tahajjudCustomTime && (
                <>
                  <Text style={[styles.subHeader, { color: colors.textMuted, marginTop: 9 }]}>
                    Qachon eslatilsin? (Bomdoddan oldin)
                  </Text>
                  <View style={styles.chipRow}>
                    {TAHAJJUD_OFFSETS.map((opt) => {
                      const active = settings.tahajjudReminderOffset === opt.val;
                      return (
                        <TouchableOpacity
                          key={opt.val}
                          onPress={() => updateSettings({ tahajjudReminderOffset: opt.val })}
                          style={[
                            styles.chip,
                            {
                              backgroundColor: active ? colors.primary : colors.surfaceAlt,
                              borderColor: active ? colors.gold : colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              { color: active ? colors.primaryText : colors.text },
                            ]}
                            numberOfLines={1}
                          >
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              )}

              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <Text style={[styles.subHeader, { color: colors.textMuted }]}>
                Tahajjud tovushi (bosib eshitib ko‘ring)
              </Text>
              <View style={styles.chipRow}>
                {TAHAJJUD_SOUNDS.map((s) => {
                  const currentSound = settings.tahajjudSound ?? 'alarm';
                  const active = currentSound === s.key;
                  const isPlayingThis =
                    (s.key === 'alarm' && playingKey === 'alarm') ||
                    (s.key === 'chime' && playingKey === 'chime') ||
                    (s.key === 'adhan' && playingKey === settings.adhanSound);
                  return (
                    <TouchableOpacity
                      key={s.key}
                      activeOpacity={0.8}
                      onPress={() => handleSelectTahajjudSound(s.key)}
                      style={[
                        styles.chip,
                        styles.soundChipRow,
                        {
                          backgroundColor: active ? colors.primary : colors.surfaceAlt,
                          borderColor: active ? colors.gold : colors.border,
                        },
                      ]}
                    >
                      {isPlayingThis && (
                        <Ionicons
                          name="volume-high"
                          size={12}
                          color={active ? colors.primaryText : colors.gold}
                        />
                      )}
                      <Text
                        style={[
                          styles.chipText,
                          { color: active ? colors.primaryText : colors.text },
                        ]}
                        numberOfLines={1}
                      >
                        {s.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Extra Reminders (Juma & Saharlik) */}
            <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
              Qo‘shimcha eslatmalar
            </Text>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.rowBetween}>
                <View style={styles.rowLeft}>
                  <View style={[styles.iconBox, { backgroundColor: 'rgba(52, 211, 153, 0.14)' }]}>
                    <Ionicons name="sunny-outline" size={17} color="#34D399" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: colors.text }]}>
                      Juma eslatmasi
                    </Text>
                    <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                      Juma kuni Peshindan 1 soat oldin
                    </Text>
                  </View>
                </View>
                <Switch
                  value={settings.jumaReminderEnabled}
                  onValueChange={(v) => void ensureNotifThenUpdate({ jumaReminderEnabled: v })}
                  trackColor={{ false: colors.border, true: '#34D399' }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={[styles.divider, { backgroundColor: colors.border }]} />

              <View style={styles.rowBetween}>
                <View style={styles.rowLeft}>
                  <View style={[styles.iconBox, { backgroundColor: colors.goldSoft }]}>
                    <Ionicons name="moon-outline" size={17} color={colors.gold} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: colors.text }]}>
                      Saharlik eslatmasi
                    </Text>
                    <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                      Ramazon va sunnat ro‘za kunlari Bomdoddan 30 daq oldin
                    </Text>
                  </View>
                </View>
                <Switch
                  value={settings.fastingReminderEnabled}
                  onValueChange={(v) => void ensureNotifThenUpdate({ fastingReminderEnabled: v })}
                  trackColor={{ false: colors.border, true: colors.primaryLight }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={[styles.divider, { backgroundColor: colors.border }]} />

              <View style={styles.rowBetween}>
                <View style={styles.rowLeft}>
                  <View style={[styles.iconBox, { backgroundColor: 'rgba(229, 185, 76, 0.16)' }]}>
                    <Ionicons name="checkmark-done-outline" size={17} color={colors.gold} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: colors.text }]}>
                      Namozdan 30 daq keyin so‘rash
                    </Text>
                    <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                      «O‘qidingizmi?» (Ha / Yo‘q) — avtomatik belgilash va Qazo
                    </Text>
                  </View>
                </View>
                <Switch
                  value={settings.postPrayerCheckEnabled}
                  onValueChange={(v) => void ensureNotifThenUpdate({ postPrayerCheckEnabled: v })}
                  trackColor={{ false: colors.border, true: colors.gold }}
                  thumbColor="#FFFFFF"
                />
              </View>

              {Platform.OS === 'android' && (
                <>
                  <View style={[styles.divider, { backgroundColor: colors.border }]} />
                  <View style={styles.rowBetween}>
                    <View style={styles.rowLeft}>
                      <View style={[styles.iconBox, { backgroundColor: 'rgba(153, 246, 228, 0.14)' }]}>
                        <Ionicons name="radio-outline" size={17} color="#34D399" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.rowTitle, { color: colors.text }]}>
                          Ekranda ko‘rsatish (namoz satri)
                        </Text>
                        <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                          Bildirishnoma pardasida keyingi namoz doim ko‘rinib turadi
                        </Text>
                      </View>
                    </View>
                    <Switch
                      value={settings.livePrayerBarEnabled}
                      onValueChange={(v) => {
                        void (async () => {
                          if (v) {
                            const ok = await requestNotificationPermission();
                            if (!ok) {
                              Alert.alert(
                                'Ruxsat kerak',
                                'Ekranda ko‘rsatish uchun bildirishnoma ruxsatini yoqing.'
                              );
                              return;
                            }
                          }
                          updateSettings({ livePrayerBarEnabled: v });
                        })();
                      }}
                      trackColor={{ false: colors.border, true: '#34D399' }}
                      thumbColor="#FFFFFF"
                    />
                  </View>
                </>
              )}
            </View>
          </ScrollView>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 72,
    gap: 2,
  },
  backText: {
    fontSize: 13,
    fontWeight: '700',
  },
  title: { fontSize: 17.5, fontWeight: '800' },
  closeBtn: { padding: 4, width: 32, alignItems: 'flex-end' },
  content: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 32 },
  sectionTitle: {
    fontSize: 11.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 11,
    marginBottom: 6,
    marginLeft: 4,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 11,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: { fontSize: 14.5, fontWeight: '600' },
  rowSub: { fontSize: 11.5, marginTop: 1 },
  segmented: {
    flexDirection: 'row',
    gap: 8,
  },
  segBtn: {
    flex: 1,
    borderRadius: 11,
    borderWidth: 1.5,
    paddingVertical: 8,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  segLabel: { fontSize: 14, fontWeight: '700' },
  segSub: { fontSize: 10.5, marginTop: 1, textAlign: 'center' },
  divider: { height: 1, marginVertical: 9 },
  subHeader: { fontSize: 12, fontWeight: '600', marginBottom: 7 },
  chipRow: { flexDirection: 'row', gap: 6 },
  chip: {
    flex: 1,
    paddingVertical: 7,
    paddingHorizontal: 4,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
  },
  chipText: { fontSize: 11.5, fontWeight: '700' },
  openNotifBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 10,
    paddingVertical: 9,
    paddingHorizontal: 11,
    borderRadius: 10,
    borderWidth: 1,
  },
  openNotifBtnText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
  },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 9,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  testBtnText: { fontSize: 13, fontWeight: '700' },
  nextAlarmText: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  testBtnRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 9,
  },
  testBtnHalf: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  testBtnHalfText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  soundGrid: {
    flexDirection: 'row',
    gap: 7,
  },
  soundPill: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  soundPillTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  soundPillTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  tapHint: {
    fontSize: 11.5,
    textAlign: 'center',
    marginTop: 8,
  },
  playingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 11,
    borderWidth: 1,
    paddingVertical: 9,
    paddingHorizontal: 12,
    marginTop: 10,
  },
  playingBannerText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  soundChipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  timePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  timePickerBtnText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  pickerPanel: {
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  pickerDisplay: {
    fontSize: 34,
    fontWeight: '800',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  pickerControls: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  pickerCol: {
    flex: 1,
    alignItems: 'center',
  },
  pickerColLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 5,
  },
  stepperRow: {
    flexDirection: 'row',
    gap: 5,
    width: '100%',
  },
  stepBtn: {
    flex: 1,
    height: 36,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: {
    fontSize: 18,
    fontWeight: '800',
  },
  stepBtnSmall: {
    flex: 1,
    height: 36,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnSmallText: {
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  pickerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  pickerActionBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
  },
  pickerActionText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  soundPillSub: {
    fontSize: 10.5,
    marginTop: 1,
  },
  previewFullBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 9,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  previewFullBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  methodHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  prayerModeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  prayerModeTitleWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  prayerModeTime: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
    fontWeight: '600',
  },
  bellChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 99,
    borderWidth: 1,
  },
  prayerHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  quickIconPill: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  modeRow: {
    flexDirection: 'row',
    gap: 6,
  },
  modePill: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  modePillText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  footerNote: {
    fontSize: 11.5,
    lineHeight: 16.5,
    textAlign: 'center',
    marginTop: 14,
    paddingHorizontal: 8,
  },
  bentoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 10,
  },
  bentoTile: {
    width: '48.2%',
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
  },
  bentoTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    marginTop: 10,
  },
  bentoVal: {
    fontSize: 12,
    fontWeight: '800',
    marginTop: 2,
  },
  bentoActionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  otaCompactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 12,
  },
  otaCheckPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 99,
    borderWidth: 1,
  },
  otaCheckPillText: {
    fontSize: 12,
    fontWeight: '800',
  },
  notifActionRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 10,
  },
  notifActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  notifActionText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
});
