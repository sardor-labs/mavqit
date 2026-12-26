import React, { useEffect, useState } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import { CALCULATION_METHODS } from '../data/islamicDates';
import { useApp } from '../context/AppContext';
import { ADHAN_SOUNDS, adhanPlayer } from '../services/adhanPlayer';
import { sendTestNotification } from '../services/notifications';
import { checkUpdateManually, getOtaMeta } from '../services/otaUpdates';
import { useTheme } from '../theme/ThemeContext';
import { AdhanSoundKey } from '../types';

interface SettingsModalProps {
  visible: boolean;
  onClose: () => void;
}

const SHORT_ADHAN_LABELS: Record<AdhanSoundKey, { title: string; sub: string }> = {
  makkah: { title: 'Makka', sub: 'Onlayn' },
  madinah: { title: 'Madina', sub: 'Onlayn' },
  chime: { title: 'Oflayn', sub: 'Mayin ovoz' },
};

export const SettingsModal: React.FC<SettingsModalProps> = ({ visible, onClose }) => {
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? StatusBar.currentHeight ?? 36 : 0
  );
  const { colors, isDark, setThemeMode } = useTheme();
  const { city, settings, updateSettings, enableNotifications, scheduledCount } = useApp();
  const [playingKey, setPlayingKey] = useState<AdhanSoundKey | null>(null);
  const [sendingTest, setSendingTest] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [methodsExpanded, setMethodsExpanded] = useState(false);
  const otaMeta = getOtaMeta();
  const selectedMethod =
    CALCULATION_METHODS.find((m) => m.id === settings.method) ?? CALCULATION_METHODS[0];

  const handleCheckUpdate = async () => {
    setCheckingUpdate(true);
    const res = await checkUpdateManually();
    setCheckingUpdate(false);
    if (res.status !== 'updated') {
      Alert.alert('Yangilanish', res.message);
    }
  };

  useEffect(() => {
    return adhanPlayer.subscribe(({ playing, key }) => {
      setPlayingKey(playing ? key : null);
    });
  }, []);

  useEffect(() => {
    if (!visible) {
      adhanPlayer.stop();
      setMethodsExpanded(false);
    }
  }, [visible]);

  const handleToggleMasterNotif = async (val: boolean) => {
    const ok = await enableNotifications(val);
    if (!ok && val) {
      Alert.alert(
        'Ruxsat kerak',
        "Bildirishnomalar yuborish uchun telefon sozlamalaridan ruxsat bering."
      );
    }
  };

  const handleTestNotification = async () => {
    setSendingTest(true);
    const ok = await sendTestNotification(city.uzName);
    setSendingTest(false);
    if (!ok) {
      Alert.alert(
        'Bildirishnoma yuborilmadi',
        "Iltimos, ilovaga bildirishnoma ruxsatini yoqing (Android/iOS qurilmada tekshiring)."
      );
    } else {
      Alert.alert('Tayyor', '2 soniyadan keyin sinov bildirishnomasi keladi.');
    }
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
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Text style={[styles.title, { color: colors.text }]}>Sozlamalar</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Theme */}
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>Ko‘rinish</Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.rowBetween}>
              <View style={styles.rowLeft}>
                <View style={[styles.iconBox, { backgroundColor: colors.surfaceAlt }]}>
                  <Ionicons name={isDark ? 'moon' : 'sunny'} size={17} color={colors.gold} />
                </View>
                <View>
                  <Text style={[styles.rowTitle, { color: colors.text }]}>Tungi (qorong‘u) rejim</Text>
                  <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                    {isDark ? 'AMOLED qora va oltin' : 'Yorug‘ krem va oltin'}
                  </Text>
                </View>
              </View>
              <Switch
                value={isDark}
                onValueChange={(v) => setThemeMode(v ? 'dark' : 'light')}
                trackColor={{ false: colors.border, true: colors.primaryLight }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>

          {/* Madhab */}
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>Mazhab (Asr vaqti)</Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.segmented}>
              {[
                { val: 1 as const, label: 'Hanafiy', sub: 'O‘zbekiston (standart)' },
                { val: 0 as const, label: 'Shafi‘iy', sub: 'Boshqa mazhablar' },
              ].map((opt) => {
                const active = settings.school === opt.val;
                return (
                  <TouchableOpacity
                    key={opt.val}
                    onPress={() => updateSettings({ school: opt.val })}
                    style={[
                      styles.segBtn,
                      {
                        backgroundColor: active ? colors.primary : colors.surfaceAlt,
                        borderColor: active ? colors.gold : 'transparent',
                      },
                    ]}
                  >
                    <Text style={[styles.segLabel, { color: active ? colors.primaryText : colors.text }]}>
                      {opt.label}
                    </Text>
                    <Text
                      style={[
                        styles.segSub,
                        { color: active ? colors.primaryText : colors.textMuted, opacity: active ? 0.85 : 1 },
                      ]}
                    >
                      {opt.sub}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Notifications */}
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
            Azon va Bildirishnomalar
          </Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.rowBetween}>
              <View style={styles.rowLeft}>
                <View style={[styles.iconBox, { backgroundColor: colors.surfaceAlt }]}>
                  <Ionicons name="notifications" size={18} color={colors.primaryLight} />
                </View>
                <View>
                  <Text style={[styles.rowTitle, { color: colors.text }]}>
                    Namoz eslatmalari
                  </Text>
                  <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                    {settings.notificationsEnabled
                      ? `${scheduledCount} ta eslatma rejalashtirilgan`
                      : 'O‘chirilgan'}
                  </Text>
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

            <Text style={[styles.subHeader, { color: colors.text }]}>
              Namozdan oldingi eslatma
            </Text>
            <View style={styles.chipRow}>
              {([0, 10, 15] as const).map((min) => {
                const active = settings.preReminderMinutes === min;
                return (
                  <TouchableOpacity
                    key={min}
                    onPress={() => updateSettings({ preReminderMinutes: min })}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? colors.primary : colors.surfaceAlt,
                        borderColor: active ? colors.gold : colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: active ? colors.primaryText : colors.text }]}>
                      {min === 0 ? 'O‘chirilgan' : `${min} daq oldin`}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              activeOpacity={0.78}
              onPress={handleTestNotification}
              disabled={sendingTest}
              style={[
                styles.testBtn,
                { backgroundColor: colors.goldSoft, borderColor: colors.gold },
              ]}
            >
              <Ionicons name="paper-plane-outline" size={16} color={colors.goldText} />
              <Text style={[styles.testBtnText, { color: colors.goldText }]}>
                {sendingTest ? 'Yuborilmoqda...' : 'Sinov bildirishnomasi yuborish'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Adhan Audio Preview (Compact 3-column grid + single preview button) */}
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>Azon ovozi</Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.soundGrid}>
              {ADHAN_SOUNDS.map((sound) => {
                const isSelected = settings.adhanSound === sound.key;
                const short = SHORT_ADHAN_LABELS[sound.key];
                return (
                  <TouchableOpacity
                    key={sound.key}
                    activeOpacity={0.8}
                    onPress={() => {
                      if (playingKey && playingKey !== sound.key) {
                        adhanPlayer.stop();
                      }
                      updateSettings({ adhanSound: sound.key });
                    }}
                    style={[
                      styles.soundPill,
                      {
                        backgroundColor: isSelected ? colors.primary : colors.surfaceAlt,
                        borderColor: isSelected ? colors.gold : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.soundPillTitle,
                        { color: isSelected ? colors.primaryText : colors.text },
                      ]}
                      numberOfLines={1}
                    >
                      {short.title}
                    </Text>
                    <Text
                      style={[
                        styles.soundPillSub,
                        {
                          color: isSelected ? colors.primaryText : colors.textMuted,
                          opacity: isSelected ? 0.85 : 1,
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

            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => adhanPlayer.play(settings.adhanSound)}
              style={[
                styles.previewFullBtn,
                {
                  backgroundColor: playingKey ? colors.danger : colors.goldSoft,
                  borderColor: playingKey ? colors.danger : colors.gold,
                },
              ]}
            >
              <Ionicons
                name={playingKey ? 'stop' : 'play'}
                size={15}
                color={playingKey ? '#FFFFFF' : colors.goldText}
              />
              <Text
                style={[
                  styles.previewFullBtnText,
                  { color: playingKey ? '#FFFFFF' : colors.goldText },
                ]}
              >
                {playingKey ? 'To‘xtatish' : 'Azonni tinglash'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Calculation Method (Collapsible) */}
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
            Hisoblash usuli
          </Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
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

          {/* OTA Auto-Update Info */}
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
            Ilova va Yangilanish (OTA)
          </Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.rowBetween}>
              <View style={styles.rowLeft}>
                <View style={[styles.iconBox, { backgroundColor: colors.goldSoft }]}>
                  <Ionicons name="cloud-download-outline" size={18} color={colors.gold} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowTitle, { color: colors.text }]}>
                    Mavqit v{otaMeta.version}
                  </Text>
                  <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                    {otaMeta.isEnabled
                      ? `Avtomatik yangilanish faol · #${otaMeta.updateId}`
                      : 'Avtomatik yangilanish tayyorlanmoqda'}
                  </Text>
                </View>
              </View>
            </View>
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={handleCheckUpdate}
              disabled={checkingUpdate}
              style={[
                styles.testBtn,
                { backgroundColor: colors.goldSoft, borderColor: colors.gold },
              ]}
            >
              <Ionicons name="refresh-outline" size={16} color={colors.goldText} />
              <Text style={[styles.testBtnText, { color: colors.goldText }]}>
                {checkingUpdate ? 'Tekshirilmoqda...' : 'Yangilanishni tekshirish'}
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.footerNote, { color: colors.textMuted }]}>
            Namoz vaqtlari Butun Dunyo Islom Uyushmasi (Muslim World League) va Aladhan API orqali
            dunyoning istalgan shahri uchun olinadi. Internet bo‘lmasa, oflayn astronomik hisoblash
            ishga tushadi.
          </Text>
        </ScrollView>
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
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  title: { fontSize: 18, fontWeight: '700' },
  closeBtn: { padding: 4 },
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
  subHeader: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  chipRow: { flexDirection: 'row', gap: 7 },
  chip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
  },
  chipText: { fontSize: 12, fontWeight: '600' },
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
  soundPillTitle: {
    fontSize: 13,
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
  footerNote: {
    fontSize: 11.5,
    lineHeight: 16.5,
    textAlign: 'center',
    marginTop: 14,
    paddingHorizontal: 8,
  },
});
