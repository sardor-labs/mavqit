import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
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

export const SettingsModal: React.FC<SettingsModalProps> = ({ visible, onClose }) => {
  const { colors, isDark, setThemeMode } = useTheme();
  const { city, settings, updateSettings, enableNotifications, scheduledCount } = useApp();
  const [playingKey, setPlayingKey] = useState<AdhanSoundKey | null>(null);
  const [sendingTest, setSendingTest] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const otaMeta = getOtaMeta();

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
      <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Text style={[styles.title, { color: colors.text }]}>Sozlamalar</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          {/* Theme */}
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>Ko‘rinish</Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.rowBetween}>
              <View style={styles.rowLeft}>
                <View style={[styles.iconBox, { backgroundColor: colors.surfaceAlt }]}>
                  <Ionicons name={isDark ? 'moon' : 'sunny'} size={18} color={colors.gold} />
                </View>
                <View>
                  <Text style={[styles.rowTitle, { color: colors.text }]}>Tungi (qorong‘u) rejim</Text>
                  <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                    {isDark ? 'Qorong‘u zumrad mavzu faol' : 'Yorug‘ zumrad mavzu faol'}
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

          {/* Adhan Audio Preview */}
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>Azon ovozi</Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {ADHAN_SOUNDS.map((sound, idx) => {
              const isSelected = settings.adhanSound === sound.key;
              const isPlaying = playingKey === sound.key;
              return (
                <View key={sound.key}>
                  {idx > 0 && <View style={[styles.divider, { backgroundColor: colors.border }]} />}
                  <View style={styles.soundRow}>
                    <TouchableOpacity
                      style={styles.soundSelect}
                      onPress={() => updateSettings({ adhanSound: sound.key })}
                    >
                      <Ionicons
                        name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                        size={20}
                        color={isSelected ? colors.primaryLight : colors.textMuted}
                      />
                      <View style={{ marginLeft: 10, flex: 1 }}>
                        <Text style={[styles.rowTitle, { color: colors.text }]}>{sound.label}</Text>
                        <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                          {sound.subtitle}
                        </Text>
                      </View>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => adhanPlayer.play(sound.key)}
                      style={[
                        styles.playBtn,
                        { backgroundColor: isPlaying ? colors.danger : colors.primary },
                      ]}
                    >
                      <Ionicons
                        name={isPlaying ? 'stop' : 'play'}
                        size={15}
                        color={isPlaying ? '#FFFFFF' : colors.primaryText}
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>

          {/* Calculation Method */}
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
            Hisoblash usuli (Aladhan API)
          </Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {CALCULATION_METHODS.map((m, idx) => {
              const active = settings.method === m.id;
              return (
                <View key={m.id}>
                  {idx > 0 && <View style={[styles.divider, { backgroundColor: colors.border }]} />}
                  <TouchableOpacity
                    style={styles.methodRow}
                    onPress={() => updateSettings({ method: m.id })}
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
                      size={22}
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
      </SafeAreaView>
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
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  title: { fontSize: 18, fontWeight: '700' },
  closeBtn: { padding: 4 },
  content: { padding: 16, paddingBottom: 40 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 14,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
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
    gap: 12,
    flex: 1,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: { fontSize: 15, fontWeight: '600' },
  rowSub: { fontSize: 12, marginTop: 2 },
  segmented: {
    flexDirection: 'row',
    gap: 10,
  },
  segBtn: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1.5,
    paddingVertical: 10,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  segLabel: { fontSize: 14.5, fontWeight: '700' },
  segSub: { fontSize: 11, marginTop: 2, textAlign: 'center' },
  divider: { height: 1, marginVertical: 12 },
  subHeader: { fontSize: 13.5, fontWeight: '600', marginBottom: 8 },
  chipRow: { flexDirection: 'row', gap: 8 },
  chip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  chipText: { fontSize: 12.5, fontWeight: '600' },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 12,
    paddingVertical: 10,
    borderRadius: 11,
    borderWidth: 1,
  },
  testBtnText: { fontSize: 13.5, fontWeight: '700' },
  soundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  soundSelect: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  playBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  footerNote: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 20,
    paddingHorizontal: 8,
  },
});
