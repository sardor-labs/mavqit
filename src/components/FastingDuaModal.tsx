import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { FastingDayInfo } from '../data/islamicDates';
import { useTheme } from '../theme/ThemeContext';

interface FastingDuaModalProps {
  visible: boolean;
  onClose: () => void;
  fastingInfo: FastingDayInfo | null;
  saharlikTime: string;
  iftorlikTime: string;
  fajrTime: string;
}

function hhmmToTodayMs(hhmm: string, base: Date): number | null {
  if (!/^\d{2}:\d{2}$/.test(hhmm)) return null;
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10));
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, m, 0, 0);
  return d.getTime();
}

function formatHMS(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const FastingDuaModal: React.FC<FastingDuaModalProps> = ({
  visible,
  onClose,
  fastingInfo,
  saharlikTime,
  iftorlikTime,
  fajrTime,
}) => {
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? StatusBar.currentHeight ?? 36 : 0
  );
  const { colors, isDark } = useTheme();

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [tab, setTab] = useState<'sahar' | 'iftor'>('sahar');

  useEffect(() => {
    if (!visible) return;
    const now = new Date();
    setNowMs(now.getTime());
    const fajrMs = hhmmToTodayMs(fajrTime, now);
    setTab(fajrMs && now.getTime() >= fajrMs ? 'iftor' : 'sahar');

    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [visible, fajrTime]);

  const countdown = useMemo(() => {
    const base = new Date(nowMs);
    const saharMs = hhmmToTodayMs(saharlikTime, base);
    const fajrMs = hhmmToTodayMs(fajrTime, base);
    const iftorMs = hhmmToTodayMs(iftorlikTime, base);

    if (saharMs && nowMs < saharMs) {
      return {
        label: 'Saharlik tugashiga',
        value: formatHMS(saharMs - nowMs),
        tone: 'emerald' as const,
      };
    }
    if (fajrMs && nowMs < fajrMs) {
      return {
        label: 'Bomdod (og‘iz yopish)ga',
        value: formatHMS(fajrMs - nowMs),
        tone: 'gold' as const,
      };
    }
    if (iftorMs && nowMs < iftorMs) {
      return {
        label: 'Iftorlikka qoldi',
        value: formatHMS(iftorMs - nowMs),
        tone: 'gold' as const,
      };
    }
    return {
      label: 'Iftorlik vaqti kirdi',
      value: 'Barakalloh ✓',
      tone: 'emerald' as const,
    };
  }, [nowMs, saharlikTime, fajrTime, iftorlikTime]);

  const isRamadan = Boolean(fastingInfo?.isRamadan);

  const saharArabic = isRamadan
    ? 'نَوَيْتُ أَنْ أَصُومَ صَوْمَ شَهْرِ رَمَضَانَ مِنَ الْفَجْرِ إِلَى الْمَغْرِبِ خَالِصًا لِلَّهِ تَعَالَى، اللَّهُ أَكْبَرُ'
    : 'نَوَيْتُ أَنْ أَصُومَ هَذَا الْيَوْمَ تَطَوُّعًا خَالِصًا لِلَّهِ تَعَالَى، اللَّهُ أَكْبَرُ';

  const saharTranslit = isRamadan
    ? 'Navaytu an asuma sovma shahri ramazona minal fajri ilal mag‘ribi xolisan lillahi ta‘ala. Allohu akbar.'
    : 'Navaytu an asuma hazal yavma tatavvu‘an xolisan lillahi ta‘ala. Allohu akbar.';

  const saharMeaning = isRamadan
    ? 'Ramazon oyining ro‘zasini tong otgandan quyosh botgunicha xolis Alloh uchun tutishni niyat qildim. Allohu akbar.'
    : 'Bugungi sunnat (nafl) ro‘zani xolis Alloh taolo uchun tutishni niyat qildim. Allohu akbar.';

  const iftorArabic1 =
    'اللَّهُمَّ لَكَ صُمْتُ وَبِكَ آمَنْتُ وَعَلَيْكَ تَوَكَّلْتُ وَعَلَى رِزْقِكَ أَفْطَرْتُ، فَاغْفِرْ لِي مَا قَدَّمْتُ وَمَا أَخَّرْتُ';
  const iftorTranslit1 =
    'Allohumma laka sumtu va bika amantu va ‘alayka tavakkaltu va ‘ala rizqika aftortu, fag‘fir liy ma qoddamtu va ma axxortu.';
  const iftorMeaning1 =
    'Ey Alloh! Sening uchun ro‘za tutdim, Senga iymon keltirdim, Senga tavakkal qildim va Sen bergan rizq bilan iftor qildim. Avvalgi va keyingi gunohlarimni mag‘firat qilgin.';

  const iftorArabic2 =
    'ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الأَجْرُ إِنْ شَاءَ اللَّهُ';
  const iftorTranslit2 =
    'Zahabaz-zoma’u vabtallatil ‘uruqu va sabatal ajru inshaAlloh.';
  const iftorMeaning2 =
    'Chanqoq ketdi, tomirlar namlandi va inshaAlloh ajr sobit bo‘ldi. (Abu Dovud)';

  const handleShare = async () => {
    const text =
      tab === 'sahar'
        ? `Saharlik (og‘iz yopish) duosi\n\n${saharArabic}\n\n${saharTranslit}\n\nMa’nosi: ${saharMeaning}\n\n(Mavqit · Saharlik: ${saharlikTime})`
        : `Iftorlik (og‘iz ochish) duosi\n\n${iftorArabic1}\n\n${iftorTranslit1}\n\nMa’nosi: ${iftorMeaning1}\n\n(Mavqit · Iftorlik: ${iftorlikTime})`;
    try {
      await Share.share({ message: text });
    } catch {
      // Dismissed
    }
  };

  const glassBorder = isDark ? 'rgba(153, 246, 228, 0.22)' : 'rgba(6, 95, 70, 0.16)';
  const accentText = isDark ? '#99F6E4' : '#065F46';
  const activeBg = isDark ? 'rgba(52, 211, 153, 0.18)' : 'rgba(6, 95, 70, 0.12)';
  const cardBg = isDark ? 'rgba(14, 30, 34, 0.72)' : 'rgba(255, 255, 255, 0.90)';

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <LinearGradient
        colors={
          isDark
            ? ['#072427', '#041216', '#050507']
            : ['#ECF7F4', '#F6FAF8', '#FCF9F2']
        }
        style={[
          styles.root,
          { paddingTop: topInset + 10, paddingBottom: Math.max(insets.bottom, 20) },
        ]}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.eyebrow, { color: colors.gold }]}>
              {fastingInfo?.label?.toUpperCase() ?? 'RO‘ZA DUOLARI'}
            </Text>
            <Text style={[styles.title, { color: colors.text }]}>
              Saharlik va Iftorlik
            </Text>
          </View>
          <TouchableOpacity
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: cardBg, borderColor: glassBorder }]}
          >
            <Ionicons name="close" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          {/* Live Countdown Glass Card */}
          <View style={[styles.countdownCard, { backgroundColor: cardBg, borderColor: glassBorder }]}>
            <Text style={[styles.cdLabel, { color: colors.textMuted }]}>
              {countdown.label}
            </Text>
            <Text
              style={[
                styles.cdValue,
                {
                  color:
                    countdown.tone === 'emerald'
                      ? isDark
                        ? '#34D399'
                        : '#065F46'
                      : colors.goldText,
                },
              ]}
            >
              {countdown.value}
            </Text>
            <View style={styles.timeChipsRow}>
              <View style={[styles.timeChip, { borderColor: glassBorder }]}>
                <Text style={[styles.timeChipLbl, { color: colors.textMuted }]}>Saharlik</Text>
                <Text style={[styles.timeChipVal, { color: colors.goldText }]}>{saharlikTime}</Text>
              </View>
              <View style={[styles.timeChip, { borderColor: glassBorder }]}>
                <Text style={[styles.timeChipLbl, { color: colors.textMuted }]}>Iftorlik</Text>
                <Text style={[styles.timeChipVal, { color: colors.goldText }]}>{iftorlikTime}</Text>
              </View>
            </View>
          </View>

          {/* Switcher */}
          <View
            style={[
              styles.switcher,
              { backgroundColor: isDark ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.75)', borderColor: glassBorder },
            ]}
          >
            {[
              { key: 'sahar' as const, label: 'Og‘iz yopish' },
              { key: 'iftor' as const, label: 'Og‘iz ochish' },
            ].map((opt) => {
              const active = tab === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  activeOpacity={0.82}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setTab(opt.key);
                  }}
                  style={[
                    styles.switchBtn,
                    active && {
                      backgroundColor: activeBg,
                      borderColor: accentText,
                      borderWidth: 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.switchText,
                      { color: active ? accentText : colors.textMuted },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Dua Content */}
          {tab === 'sahar' ? (
            <View style={[styles.duaCard, { backgroundColor: cardBg, borderColor: glassBorder }]}>
              <Text style={[styles.duaTag, { color: accentText }]}>
                {isRamadan ? 'RAMAZON NIYATI' : 'SUNNAT / NAFL RO‘ZA NIYATI'}
              </Text>
              <Text style={[styles.arabic, { color: isDark ? '#FEF3C7' : '#064E3B' }]}>
                {saharArabic}
              </Text>
              <Text style={[styles.translit, { color: colors.text }]}>{saharTranslit}</Text>
              <View style={[styles.divider, { backgroundColor: glassBorder }]} />
              <Text style={[styles.meaningLbl, { color: colors.goldText }]}>Ma’nosi:</Text>
              <Text style={[styles.meaning, { color: colors.textMuted }]}>{saharMeaning}</Text>
            </View>
          ) : (
            <View style={styles.iftorList}>
              <View style={[styles.duaCard, { backgroundColor: cardBg, borderColor: glassBorder }]}>
                <Text style={[styles.duaTag, { color: accentText }]}>ASOSIY IFTOR DUOSI</Text>
                <Text style={[styles.arabic, { color: isDark ? '#FEF3C7' : '#064E3B' }]}>
                  {iftorArabic1}
                </Text>
                <Text style={[styles.translit, { color: colors.text }]}>{iftorTranslit1}</Text>
                <View style={[styles.divider, { backgroundColor: glassBorder }]} />
                <Text style={[styles.meaningLbl, { color: colors.goldText }]}>Ma’nosi:</Text>
                <Text style={[styles.meaning, { color: colors.textMuted }]}>{iftorMeaning1}</Text>
              </View>

              <View style={[styles.duaCard, { backgroundColor: cardBg, borderColor: glassBorder }]}>
                <Text style={[styles.duaTag, { color: accentText }]}>SUNNAT IFTOR DUOSI</Text>
                <Text style={[styles.arabic, { color: isDark ? '#FEF3C7' : '#064E3B' }]}>
                  {iftorArabic2}
                </Text>
                <Text style={[styles.translit, { color: colors.text }]}>{iftorTranslit2}</Text>
                <View style={[styles.divider, { backgroundColor: glassBorder }]} />
                <Text style={[styles.meaningLbl, { color: colors.goldText }]}>Ma’nosi:</Text>
                <Text style={[styles.meaning, { color: colors.textMuted }]}>{iftorMeaning2}</Text>
              </View>
            </View>
          )}

          {/* Share Button */}
          <TouchableOpacity
            activeOpacity={0.84}
            onPress={() => void handleShare()}
            style={[
              styles.shareBtn,
              {
                backgroundColor: activeBg,
                borderColor: accentText,
              },
            ]}
          >
            <Ionicons name="share-social-outline" size={17} color={accentText} />
            <Text style={[styles.shareText, { color: accentText }]}>Duoni ulashish</Text>
          </TouchableOpacity>
        </ScrollView>
      </LinearGradient>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  eyebrow: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 12,
  },
  countdownCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    alignItems: 'center',
  },
  cdLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  cdValue: {
    fontSize: 32,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    marginTop: 3,
  },
  timeChipsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
    width: '100%',
  },
  timeChip: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 7,
    alignItems: 'center',
  },
  timeChipLbl: {
    fontSize: 11,
    fontWeight: '600',
  },
  timeChipVal: {
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    marginTop: 1,
  },
  switcher: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    padding: 3,
    gap: 4,
  },
  switchBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 11,
    alignItems: 'center',
  },
  switchText: {
    fontSize: 13,
    fontWeight: '800',
  },
  iftorList: {
    gap: 12,
  },
  duaCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
  },
  duaTag: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.9,
    marginBottom: 10,
  },
  arabic: {
    fontSize: 25,
    fontFamily: 'UthmanicHafs',
    fontWeight: 'normal',
    lineHeight: 46,
    textAlign: 'right',
    writingDirection: 'rtl',
    includeFontPadding: true,
  },
  translit: {
    fontSize: 13.5,
    lineHeight: 20,
    fontWeight: '600',
    marginTop: 10,
  },
  divider: {
    height: 1,
    marginVertical: 11,
  },
  meaningLbl: {
    fontSize: 11.5,
    fontWeight: '800',
    marginBottom: 3,
  },
  meaning: {
    fontSize: 13,
    lineHeight: 19,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 2,
  },
  shareText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
});
