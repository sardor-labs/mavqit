import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  FlatList,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { MuallimiSoniyPanel } from '../components/MuallimiSoniyPanel';
import { QuranKhatmModal } from '../components/QuranKhatmModal';
import { SURAHS, SurahMeta } from '../data/surahs';
import {
  fetchSurahDetail,
  QuranAyah,
  stripLeadingBismillah,
  toArabicIndic,
} from '../services/quranApi';
import {
  HIFZ_REPEAT_OPTIONS,
  HifzRepeatCount,
  PLAYBACK_SPEEDS,
  quranPlayer,
  QuranPlayerState,
} from '../services/quranPlayer';
import { readJSON, STORAGE_KEYS, writeJSON } from '../services/storage';
import { useTheme } from '../theme/ThemeContext';

interface LastRead {
  surahNumber: number;
  ayahNumberInSurah: number;
}

interface QuranPrefs {
  script: 'latin' | 'cyrillic';
  showTranslation: boolean;
  fontScale: number;
  viewMode: 'kitob' | 'oyatlar' | 'yodlash';
  paperLight: boolean;
}

const ESSENTIAL_OFFLINE_SURAHS = [1, 18, 36, 56, 67] as const;

const DEFAULT_PREFS: QuranPrefs = {
  script: 'latin',
  showTranslation: true,
  fontScale: 1.0,
  viewMode: 'oyatlar',
  paperLight: false,
};

interface ReaderPalette {
  outerBg: string;
  pageBg: string;
  innerBorder: string;
  border: string;
  gold: string;
  arabic: string;
  translation: string;
  muted: string;
  highlight: string;
  badgeBg: string;
}

interface MushafPage {
  pageIndex: number;
  ayahs: Array<{ ayah: QuranAyah; globalIndex: number }>;
  firstAyah: number;
  lastAyah: number;
}

function chunkMushafPages(ayahs: QuranAyah[]): MushafPage[] {
  const pages: MushafPage[] = [];
  let bucket: Array<{ ayah: QuranAyah; globalIndex: number }> = [];
  let charCount = 0;

  for (let i = 0; i < ayahs.length; i++) {
    const ayah = ayahs[i];
    const len = ayah.arabic.length;
    if (bucket.length > 0 && (charCount + len > 1100 || bucket.length >= 15)) {
      pages.push({
        pageIndex: pages.length,
        ayahs: bucket,
        firstAyah: bucket[0].ayah.numberInSurah,
        lastAyah: bucket[bucket.length - 1].ayah.numberInSurah,
      });
      bucket = [];
      charCount = 0;
    }
    bucket.push({ ayah, globalIndex: i });
    charCount += len;
  }

  if (bucket.length > 0) {
    pages.push({
      pageIndex: pages.length,
      ayahs: bucket,
      firstAyah: bucket[0].ayah.numberInSurah,
      lastAyah: bucket[bucket.length - 1].ayah.numberInSurah,
    });
  }

  return pages;
}

function normalizeSearch(s: string): string {
  return s
    .toLowerCase()
    .replace(/['‘’`ʻʼ´]/g, '')
    .trim();
}

interface SurahRowItemProps {
  item: SurahMeta;
  memorizedCount?: number;
  surfaceColor: string;
  borderColor: string;
  goldSoftColor: string;
  goldTextColor: string;
  textColor: string;
  textMutedColor: string;
  onPress: (surah: SurahMeta) => void;
}

const SurahRowItem = memo<SurahRowItemProps>(
  ({
    item,
    memorizedCount = 0,
    surfaceColor,
    borderColor,
    goldSoftColor,
    goldTextColor,
    textColor,
    textMutedColor,
    onPress,
  }) => (
    <TouchableOpacity
      activeOpacity={0.78}
      onPress={() => onPress(item)}
      style={[
        styles.surahRow,
        { backgroundColor: surfaceColor, borderColor },
      ]}
    >
      <View
        style={[
          styles.surahNumBox,
          { backgroundColor: goldSoftColor, borderColor },
        ]}
      >
        <Text style={[styles.surahNumText, { color: goldTextColor }]}>
          {item.number}
        </Text>
      </View>
      <View style={{ flex: 1, paddingRight: 10 }}>
        <Text style={[styles.surahUzName, { color: textColor }]}>{item.uzName}</Text>
        <View style={styles.surahMetaRow}>
          <Text style={[styles.surahMeta, { color: textMutedColor }]}>
            {item.revelationType} · {item.ayahCount} oyat
          </Text>
          {memorizedCount > 0 && (
            <View style={styles.surahHifzBadge}>
              <Text style={styles.surahHifzBadgeText}>
                ✓ {memorizedCount}/{item.ayahCount}
              </Text>
            </View>
          )}
        </View>
      </View>
      <Text style={[styles.surahArabic, { color: goldTextColor }]}>
        {item.arabicName}
      </Text>
    </TouchableOpacity>
  )
);

interface AyahRowItemProps {
  item: QuranAyah;
  index: number;
  surahNumber: number;
  isPlayingThis: boolean;
  isAudioPlaying: boolean;
  isBookmarked: boolean;
  script: 'latin' | 'cyrillic';
  showTranslation: boolean;
  fontScale: number;
  palette: ReaderPalette;
  onSelectAyah: (ayahNumberInSurah: number) => void;
  onTogglePlay: (index: number, ayahNumberInSurah: number, isPlayingThis: boolean) => void;
  onToggleBookmark: (ayahNumberInSurah: number) => void;
  onShare: (item: QuranAyah) => void;
}

const AyahRowItem = memo<AyahRowItemProps>(
  ({
    item,
    index,
    surahNumber,
    isPlayingThis,
    isAudioPlaying,
    isBookmarked,
    script,
    showTranslation,
    fontScale,
    palette,
    onSelectAyah,
    onTogglePlay,
    onToggleBookmark,
    onShare,
  }) => {
    const cleanArabic = stripLeadingBismillah(item.arabic, surahNumber, item.numberInSurah);
    const translation = script === 'latin' ? item.uzLatin : item.uzCyrillic;
    const arSize = Math.round(28 * fontScale);
    const arLine = Math.round(56 * fontScale);

    return (
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => onSelectAyah(item.numberInSurah)}
        style={[
          styles.ayahCard,
          {
            backgroundColor: isPlayingThis ? palette.highlight : palette.pageBg,
            borderColor: isPlayingThis ? palette.gold : palette.border,
            borderWidth: isPlayingThis ? 1.5 : 1,
          },
        ]}
      >
        <View style={styles.ayahTop}>
          <View style={[styles.ayahNumPill, { backgroundColor: palette.badgeBg }]}>
            <Text style={[styles.ayahNumText, { color: palette.gold }]}>
              {item.numberInSurah}
            </Text>
          </View>
          <View style={styles.ayahActions}>
            <TouchableOpacity
              onPress={() => onTogglePlay(index, item.numberInSurah, isPlayingThis)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons
                name={isPlayingThis && isAudioPlaying ? 'pause-circle' : 'play-circle-outline'}
                size={24}
                color={palette.gold}
              />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onToggleBookmark(item.numberInSurah)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons
                name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
                size={20}
                color={isBookmarked ? palette.gold : palette.muted}
              />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onShare(item)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="share-outline" size={19} color={palette.muted} />
            </TouchableOpacity>
          </View>
        </View>

        <Text
          style={[
            styles.ayahArabic,
            {
              color: palette.arabic,
              fontSize: arSize,
              lineHeight: arLine,
            },
          ]}
        >
          {cleanArabic}{' '}
          <Text style={[styles.ayahMedallion, { color: palette.gold, fontSize: arSize + 1 }]}>
            {toArabicIndic(item.numberInSurah)}
          </Text>
        </Text>

        {showTranslation && translation ? (
          <Text
            style={[
              styles.ayahTranslation,
              {
                color: palette.translation,
                fontSize: Math.round(14 * fontScale),
                lineHeight: Math.round(22 * fontScale),
              },
            ]}
          >
            {translation}
          </Text>
        ) : null}
      </TouchableOpacity>
    );
  }
);

interface HifzAyahRowProps {
  item: QuranAyah;
  index: number;
  surahNumber: number;
  inRange: boolean;
  isPlayingThis: boolean;
  isAudioPlaying: boolean;
  currentRepeat: number;
  repeatCount: HifzRepeatCount;
  isMemorized: boolean;
  visMode: 'open' | 'first' | 'hide';
  isRevealed: boolean;
  script: 'latin' | 'cyrillic';
  showTranslation: boolean;
  fontScale: number;
  palette: ReaderPalette;
  isDark: boolean;
  onTogglePlay: (index: number, ayahNumberInSurah: number, isPlayingThis: boolean) => void;
  onToggleReveal: (ayahNumberInSurah: number) => void;
  onToggleMemorized: (ayahNumberInSurah: number) => void;
}

const HifzAyahRow = memo<HifzAyahRowProps>(
  ({
    item,
    index,
    surahNumber,
    inRange,
    isPlayingThis,
    isAudioPlaying,
    currentRepeat,
    repeatCount,
    isMemorized,
    visMode,
    isRevealed,
    script,
    showTranslation,
    fontScale,
    palette,
    isDark,
    onTogglePlay,
    onToggleReveal,
    onToggleMemorized,
  }) => {
    const cleanArabic = stripLeadingBismillah(item.arabic, surahNumber, item.numberInSurah);
    const words = cleanArabic.trim().split(/\s+/);
    const firstWord = words[0] ?? '';
    const hasMoreWords = words.length > 1;
    const translation = script === 'latin' ? item.uzLatin : item.uzCyrillic;
    const arSize = Math.round(27 * fontScale);
    const arLine = Math.round(54 * fontScale);
    const emerald = isDark ? '#34D399' : '#059669';
    const emeraldSoft = isDark ? 'rgba(52, 211, 153, 0.14)' : 'rgba(5, 150, 105, 0.10)';
    const emeraldBorder = isDark ? 'rgba(52, 211, 153, 0.45)' : 'rgba(5, 150, 105, 0.38)';
    const maskBg = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(154, 110, 20, 0.08)';
    const maskBorder = isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(154, 110, 20, 0.28)';

    const showFull = visMode === 'open' || isRevealed;

    const repeatLabel =
      repeatCount === 0
        ? `∞ · ${currentRepeat}`
        : `Takror ${currentRepeat}/${repeatCount}`;

    return (
      <View
        style={[
          styles.ayahCard,
          {
            backgroundColor: isPlayingThis
              ? emeraldSoft
              : isMemorized
                ? isDark
                  ? 'rgba(52, 211, 153, 0.06)'
                  : 'rgba(5, 150, 105, 0.05)'
                : palette.pageBg,
            borderColor: isPlayingThis
              ? emerald
              : isMemorized
                ? emeraldBorder
                : palette.border,
            borderWidth: isPlayingThis ? 1.5 : 1,
            opacity: inRange ? 1 : 0.45,
          },
        ]}
      >
        <View style={styles.ayahTop}>
          <View style={styles.hifzHeaderLeft}>
            <View
              style={[
                styles.ayahNumPill,
                {
                  backgroundColor: isPlayingThis || isMemorized ? emeraldSoft : palette.badgeBg,
                },
              ]}
            >
              <Text
                style={[
                  styles.ayahNumText,
                  { color: isPlayingThis || isMemorized ? emerald : palette.gold },
                ]}
              >
                {item.numberInSurah}
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => onTogglePlay(index, item.numberInSurah, isPlayingThis)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons
                name={isPlayingThis && isAudioPlaying ? 'pause-circle' : 'play-circle-outline'}
                size={24}
                color={isPlayingThis ? emerald : palette.gold}
              />
            </TouchableOpacity>

            {isPlayingThis && (
              <View
                style={[
                  styles.hifzRepeatBadge,
                  { backgroundColor: emeraldSoft, borderColor: emeraldBorder },
                ]}
              >
                <Ionicons name="repeat" size={11} color={emerald} />
                <Text style={[styles.hifzRepeatBadgeText, { color: emerald }]}>
                  {repeatLabel}
                </Text>
              </View>
            )}
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => onToggleMemorized(item.numberInSurah)}
            style={[
              styles.hifzMarkBtn,
              {
                backgroundColor: isMemorized ? emerald : 'transparent',
                borderColor: isMemorized ? emerald : palette.border,
              },
            ]}
          >
            <Ionicons
              name={isMemorized ? 'checkmark-circle' : 'ellipse-outline'}
              size={14}
              color={isMemorized ? '#050507' : palette.muted}
            />
            <Text
              style={[
                styles.hifzMarkBtnText,
                { color: isMemorized ? '#050507' : palette.muted },
              ]}
            >
              {isMemorized ? 'Yodladim' : 'Belgilash'}
            </Text>
          </TouchableOpacity>
        </View>

        {showFull ? (
          <TouchableOpacity
            activeOpacity={visMode === 'open' ? 1 : 0.85}
            disabled={visMode === 'open'}
            onPress={() => onToggleReveal(item.numberInSurah)}
          >
            <Text
              style={[
                styles.ayahArabic,
                {
                  color: palette.arabic,
                  fontSize: arSize,
                  lineHeight: arLine,
                },
              ]}
            >
              {cleanArabic}{' '}
              <Text style={[styles.ayahMedallion, { color: palette.gold, fontSize: arSize + 1 }]}>
                {toArabicIndic(item.numberInSurah)}
              </Text>
            </Text>

            {showTranslation && translation ? (
              <Text
                style={[
                  styles.ayahTranslation,
                  {
                    color: palette.translation,
                    fontSize: Math.round(13.5 * fontScale),
                    lineHeight: Math.round(21 * fontScale),
                  },
                ]}
              >
                {translation}
              </Text>
            ) : null}

            {visMode !== 'open' && isRevealed && (
              <View style={styles.hifzHideHintRow}>
                <Ionicons name="eye-off-outline" size={12} color={palette.muted} />
                <Text style={[styles.hifzHideHintText, { color: palette.muted }]}>
                  Yashirish
                </Text>
              </View>
            )}
          </TouchableOpacity>
        ) : visMode === 'first' ? (
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={() => onToggleReveal(item.numberInSurah)}
            style={styles.hifzFirstWordWrap}
          >
            <Text
              style={[
                styles.hifzFirstWordText,
                {
                  color: palette.arabic,
                  fontSize: arSize,
                  lineHeight: arLine,
                },
              ]}
            >
              {firstWord}
            </Text>
            {hasMoreWords && (
              <View
                style={[
                  styles.hifzMaskPill,
                  { backgroundColor: maskBg, borderColor: maskBorder },
                ]}
              >
                <Ionicons name="eye-outline" size={14} color={palette.muted} />
                <Text style={[styles.hifzMaskPillText, { color: palette.muted }]}>
                  ••••••  Bosib tekshiring
                </Text>
              </View>
            )}
            <Text style={[styles.ayahMedallion, { color: palette.gold, fontSize: arSize }]}>
              {toArabicIndic(item.numberInSurah)}
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={() => onToggleReveal(item.numberInSurah)}
            style={[
              styles.hifzHiddenBox,
              { backgroundColor: maskBg, borderColor: maskBorder },
            ]}
          >
            <Ionicons name="eye-outline" size={18} color={palette.muted} />
            <Text style={[styles.hifzHiddenBoxText, { color: palette.muted }]}>
              Oyat yashirilgan · Bosib tekshiring
            </Text>
            <Text style={[styles.ayahMedallion, { color: palette.gold, fontSize: Math.round(22 * fontScale) }]}>
              {toArabicIndic(item.numberInSurah)}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }
);

interface MushafPageCardProps {
  page: MushafPage;
  totalPages: number;
  surah: SurahMeta;
  showHeaderBanner: boolean;
  showBismillah: boolean;
  playingAyahIndex: number | null;
  selectedAyahNum: number | null;
  isAudioPlaying: boolean;
  bookmarkSet: Set<string>;
  fontScale: number;
  palette: ReaderPalette;
  onTapAyah: (globalIndex: number, ayahNumberInSurah: number) => void;
  onPlayAyah: (globalIndex: number, ayahNumberInSurah: number) => void;
  onToggleBookmark: (ayahNumberInSurah: number) => void;
  onShareAyah: (ayah: QuranAyah) => void;
}

const MushafPageCard = memo<MushafPageCardProps>(
  ({
    page,
    totalPages,
    surah,
    showHeaderBanner,
    showBismillah,
    playingAyahIndex,
    selectedAyahNum,
    isAudioPlaying,
    bookmarkSet,
    fontScale,
    palette,
    onTapAyah,
    onPlayAyah,
    onToggleBookmark,
    onShareAyah,
  }) => {
    const arSize = Math.round(28 * fontScale);
    const arLine = Math.round(58 * fontScale);

    const selectedEntry =
      selectedAyahNum !== null
        ? page.ayahs.find((e) => e.ayah.numberInSurah === selectedAyahNum) ?? null
        : null;

    return (
      <View
        style={[
          styles.mushafOuterFrame,
          { backgroundColor: palette.pageBg, borderColor: palette.gold },
        ]}
      >
        <View
          style={[
            styles.mushafInnerFrame,
            { borderColor: palette.innerBorder },
          ]}
        >
          {/* Ornate Surah Banner on Page 1 */}
          {showHeaderBanner && (
            <View
              style={[
                styles.surahBanner,
                { borderColor: palette.gold, backgroundColor: palette.badgeBg },
              ]}
            >
              <Text style={[styles.surahBannerArabic, { color: palette.arabic }]}>
                سُورَةُ {surah.arabicName}
              </Text>
              <Text style={[styles.surahBannerSub, { color: palette.gold }]}>
                {surah.number}. {surah.uzName} · {surah.revelationType} · {surah.ayahCount} oyat
              </Text>
            </View>
          )}

          {/* Centered Bismillah on Page 1 (except Fatiha & Tawbah) */}
          {showBismillah && (
            <Text style={[styles.mushafBismillah, { color: palette.arabic }]}>
              بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
            </Text>
          )}

          {/* Selected Ayah Quick Action Strip */}
          {selectedEntry && (
            <View
              style={[
                styles.quickActionBar,
                { backgroundColor: palette.highlight, borderColor: palette.gold },
              ]}
            >
              <Text style={[styles.quickActionLabel, { color: palette.arabic }]}>
                {selectedEntry.ayah.numberInSurah}-oyat
              </Text>
              <View style={styles.quickActionBtns}>
                <TouchableOpacity
                  onPress={() =>
                    onPlayAyah(selectedEntry.globalIndex, selectedEntry.ayah.numberInSurah)
                  }
                  style={[styles.quickActionPill, { backgroundColor: palette.gold }]}
                >
                  <Ionicons
                    name={
                      playingAyahIndex === selectedEntry.globalIndex && isAudioPlaying
                        ? 'pause'
                        : 'play'
                    }
                    size={13}
                    color="#050507"
                  />
                  <Text style={styles.quickActionPillText}>Tinglash</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => onToggleBookmark(selectedEntry.ayah.numberInSurah)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons
                    name={
                      bookmarkSet.has(`${surah.number}:${selectedEntry.ayah.numberInSurah}`)
                        ? 'bookmark'
                        : 'bookmark-outline'
                    }
                    size={19}
                    color={palette.gold}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => onShareAyah(selectedEntry.ayah)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="share-outline" size={18} color={palette.arabic} />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Continuous Flowing RTL Mushaf Text */}
          <Text
            style={[
              styles.mushafText,
              {
                color: palette.arabic,
                fontSize: arSize,
                lineHeight: arLine,
              },
            ]}
          >
            {page.ayahs.map(({ ayah, globalIndex }) => {
              const cleanArabic = stripLeadingBismillah(
                ayah.arabic,
                surah.number,
                ayah.numberInSurah
              );
              const isHighlighted =
                playingAyahIndex === globalIndex ||
                selectedAyahNum === ayah.numberInSurah;
              return (
                <Text
                  key={ayah.number}
                  onPress={() => onTapAyah(globalIndex, ayah.numberInSurah)}
                  style={
                    isHighlighted
                      ? { backgroundColor: palette.highlight }
                      : undefined
                  }
                >
                  {cleanArabic}{' '}
                  <Text
                    style={[
                      styles.ayahMedallion,
                      { color: palette.gold, fontSize: arSize + 1 },
                    ]}
                  >
                    {toArabicIndic(ayah.numberInSurah)}{' '}
                  </Text>
                </Text>
              );
            })}
          </Text>

          {/* Subtle Page Footer */}
          <View style={[styles.mushafFooter, { borderTopColor: palette.innerBorder }]}>
            <Text style={[styles.mushafFooterText, { color: palette.muted }]}>
              {page.firstAyah}–{page.lastAyah}-oyatlar
            </Text>
            <Text style={[styles.mushafFooterText, { color: palette.gold }]}>
              Sahifa {page.pageIndex + 1} / {totalPages}
            </Text>
          </View>
        </View>
      </View>
    );
  }
);

export const QuranScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();

  const [section, setSection] = useState<'quran' | 'muallim'>('quran');
  const [query, setQuery] = useState('');
  const [selectedSurah, setSelectedSurah] = useState<SurahMeta | null>(null);
  const [ayahs, setAyahs] = useState<QuranAyah[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRead, setLastRead] = useState<LastRead | null>(null);
  const [bookmarks, setBookmarks] = useState<string[]>([]); // "surah:ayah"
  const [memorized, setMemorized] = useState<string[]>([]); // "surah:ayah"
  const [showBookmarksOnly, setShowBookmarksOnly] = useState(false);
  const [prefs, setPrefs] = useState<QuranPrefs>(DEFAULT_PREFS);
  const [hifzRepeat, setHifzRepeat] = useState<HifzRepeatCount>(3);
  const [hifzVis, setHifzVis] = useState<'open' | 'first' | 'hide'>('first');
  const [hifzRangeFrom, setHifzRangeFrom] = useState(1);
  const [hifzRangeTo, setHifzRangeTo] = useState(5);
  const [hifzRevealed, setHifzRevealed] = useState<Record<number, boolean>>({});
  const [selectedKitobAyahNum, setSelectedKitobAyahNum] = useState<number | null>(null);
  const [playerState, setPlayerState] = useState<QuranPlayerState | null>(null);
  const [khatmModalVisible, setKhatmModalVisible] = useState(false);
  const [khatmDoneCount, setKhatmDoneCount] = useState(0);
  const [offlineCachedCount, setOfflineCachedCount] = useState(0);
  const [downloadingOffline, setDownloadingOffline] = useState(false);
  const [offlineProgress, setOfflineProgress] = useState('');
  const listRef = useRef<FlatList<QuranAyah> | null>(null);

  const checkEssentialOffline = useCallback(async () => {
    try {
      const keys = ESSENTIAL_OFFLINE_SURAHS.map((n) => STORAGE_KEYS.QURAN_SURAH_PREFIX + n);
      const pairs = await AsyncStorage.multiGet(keys);
      const cached = pairs.filter(([, val]) => Boolean(val)).length;
      setOfflineCachedCount(cached);
    } catch {
      // Ignore check failure
    }
  }, []);

  useEffect(() => {
    void checkEssentialOffline();
  }, [checkEssentialOffline]);

  const handleDownloadEssentials = useCallback(async () => {
    if (downloadingOffline) return;
    if (offlineCachedCount >= ESSENTIAL_OFFLINE_SURAHS.length) {
      Alert.alert(
        'Oflayn tayyor ✓',
        'Fotiha, Kahf, Yosin, Voqea va Mulk suralari telefoningizda saqlangan — internetsiz ham ochiladi.'
      );
      return;
    }
    setDownloadingOffline(true);
    let done = 0;
    let failed = 0;
    for (const num of ESSENTIAL_OFFLINE_SURAHS) {
      setOfflineProgress(`${done + 1}/${ESSENTIAL_OFFLINE_SURAHS.length}`);
      try {
        await fetchSurahDetail(num);
        done++;
      } catch {
        failed++;
      }
    }
    setDownloadingOffline(false);
    setOfflineProgress('');
    await checkEssentialOffline();
    if (failed === 0) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        'Tayyor ✓',
        'Fotiha, Kahf, Yosin, Voqea va Mulk suralari oflayn rejim uchun saqlandi.'
      );
    } else {
      Alert.alert('Internet xatosi', 'Ba’zi suralar yuklanmadi. Internetni tekshirib qayta urinib ko‘ring.');
    }
  }, [downloadingOffline, offlineCachedCount, checkEssentialOffline]);

  useEffect(() => {
    Promise.all([
      readJSON<LastRead | null>(STORAGE_KEYS.QURAN_LAST_READ, null),
      readJSON<string[]>(STORAGE_KEYS.QURAN_BOOKMARKS, []),
      readJSON<string[]>(STORAGE_KEYS.QURAN_HIFZ, []),
      readJSON<Partial<QuranPrefs> | null>(STORAGE_KEYS.QURAN_PREFS, null),
      readJSON<{ doneJuz?: number[] } | null>(STORAGE_KEYS.QURAN_KHATM, null),
    ]).then(([savedLast, savedBm, savedHifz, savedPrefs, savedKhatm]) => {
      if (savedLast && typeof savedLast.surahNumber === 'number') setLastRead(savedLast);
      if (Array.isArray(savedBm)) setBookmarks(savedBm);
      if (Array.isArray(savedHifz)) setMemorized(savedHifz);
      if (savedKhatm && Array.isArray(savedKhatm.doneJuz)) {
        setKhatmDoneCount(savedKhatm.doneJuz.length);
      }
      if (savedPrefs) {
        const vm =
          savedPrefs.viewMode === 'kitob' || savedPrefs.viewMode === 'yodlash'
            ? savedPrefs.viewMode
            : 'oyatlar';
        setPrefs({
          script: savedPrefs.script === 'cyrillic' ? 'cyrillic' : 'latin',
          showTranslation:
            typeof savedPrefs.showTranslation === 'boolean'
              ? savedPrefs.showTranslation
              : true,
          fontScale:
            typeof savedPrefs.fontScale === 'number'
              ? Math.max(0.85, Math.min(1.5, savedPrefs.fontScale))
              : 1.0,
          viewMode: vm,
          paperLight: typeof savedPrefs.paperLight === 'boolean' ? savedPrefs.paperLight : false,
        });
      }
    });
  }, []);

  useEffect(() => {
    return quranPlayer.subscribe((state) => {
      setPlayerState(state);
    });
  }, []);

  useEffect(() => {
    if (
      prefs.viewMode === 'yodlash' &&
      selectedSurah &&
      playerState?.active &&
      playerState.surahNumber === selectedSurah.number
    ) {
      quranPlayer.setHifzLoop(hifzRepeat, hifzRangeFrom - 1, hifzRangeTo - 1);
    }
  }, [
    prefs.viewMode,
    selectedSurah?.number,
    playerState?.active,
    playerState?.surahNumber,
    hifzRepeat,
    hifzRangeFrom,
    hifzRangeTo,
  ]);

  const updatePrefs = useCallback((partial: Partial<QuranPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...partial };
      void writeJSON(STORAGE_KEYS.QURAN_PREFS, next);
      return next;
    });
  }, []);

  const useLightPaper = prefs.paperLight || !isDark;

  const readerPalette = useMemo<ReaderPalette>(
    () =>
      useLightPaper
        ? {
            outerBg: '#F3EDE0',
            pageBg: '#FCF9F0',
            innerBorder: 'rgba(154, 110, 20, 0.35)',
            border: 'rgba(154, 110, 20, 0.25)',
            gold: '#9A6E14',
            arabic: '#111111',
            translation: '#44403C',
            muted: '#78716C',
            highlight: 'rgba(212, 162, 56, 0.22)',
            badgeBg: 'rgba(212, 162, 56, 0.14)',
          }
        : {
            outerBg: colors.bg,
            pageBg: '#090A0E',
            innerBorder: 'rgba(229, 185, 76, 0.28)',
            border: colors.border,
            gold: '#E5B94C',
            arabic: '#FAFAFA',
            translation: '#B4B4BC',
            muted: '#7D7D87',
            highlight: 'rgba(229, 185, 76, 0.20)',
            badgeBg: 'rgba(229, 185, 76, 0.12)',
          },
    [useLightPaper, colors.bg, colors.border]
  );

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selectedSurah !== null) {
        setSelectedSurah(null);
        return true;
      }
      if (section === 'muallim') {
        setSection('quran');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [selectedSurah, section]);

  const openSurah = useCallback(async (surah: SurahMeta, scrollToAyah?: number) => {
    setSelectedSurah(surah);
    setSelectedKitobAyahNum(null);
    setHifzRangeFrom(1);
    setHifzRangeTo(Math.min(5, surah.ayahCount));
    setHifzRevealed({});
    setAyahs([]);
    setLoading(true);
    setError(null);
    try {
      const detail = await fetchSurahDetail(surah.number);
      setAyahs(detail.ayahs);
      if (scrollToAyah && scrollToAyah > 1) {
        setTimeout(() => {
          const idx = Math.min(detail.ayahs.length - 1, scrollToAyah - 1);
          listRef.current?.scrollToIndex({ index: idx, animated: true, viewPosition: 0.1 });
        }, 250);
      }
    } catch {
      setError("Surani yuklab bo‘lmadi. Internet aloqasini tekshiring.");
    } finally {
      setLoading(false);
    }
  }, []);

  const saveLastRead = useCallback((surahNumber: number, ayahNumberInSurah: number) => {
    const next: LastRead = { surahNumber, ayahNumberInSurah };
    setLastRead(next);
    void writeJSON(STORAGE_KEYS.QURAN_LAST_READ, next);
  }, []);

  const toggleBookmark = useCallback((surahNumber: number, ayahNumberInSurah: number) => {
    const key = `${surahNumber}:${ayahNumberInSurah}`;
    setBookmarks((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
      void writeJSON(STORAGE_KEYS.QURAN_BOOKMARKS, next);
      return next;
    });
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const toggleMemorized = useCallback((surahNumber: number, ayahNumberInSurah: number) => {
    const key = `${surahNumber}:${ayahNumberInSurah}`;
    setMemorized((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
      void writeJSON(STORAGE_KEYS.QURAN_HIFZ, next);
      return next;
    });
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const handleToggleHifzReveal = useCallback((ayahNumberInSurah: number) => {
    void Haptics.selectionAsync();
    setHifzRevealed((prev) => ({
      ...prev,
      [ayahNumberInSurah]: !prev[ayahNumberInSurah],
    }));
  }, []);

  const handleToggleHifzMemorized = useCallback(
    (ayahNumberInSurah: number) => {
      if (!selectedSurah) return;
      toggleMemorized(selectedSurah.number, ayahNumberInSurah);
    },
    [selectedSurah, toggleMemorized]
  );

  const handleToggleHifzPlayAyah = useCallback(
    (index: number, ayahNumberInSurah: number, isPlayingThis: boolean) => {
      if (!selectedSurah) return;
      saveLastRead(selectedSurah.number, ayahNumberInSurah);
      if (isPlayingThis) {
        quranPlayer.togglePlayPause();
      } else {
        const inSelectedRange = index >= hifzRangeFrom - 1 && index <= hifzRangeTo - 1;
        void quranPlayer.playAyah(
          selectedSurah.number,
          selectedSurah.uzName,
          ayahs,
          index,
          inSelectedRange
            ? {
                repeatCount: hifzRepeat,
                startIndex: hifzRangeFrom - 1,
                endIndex: hifzRangeTo - 1,
              }
            : {
                repeatCount: hifzRepeat,
                startIndex: null,
                endIndex: null,
              }
        );
      }
    },
    [selectedSurah, ayahs, saveLastRead, hifzRepeat, hifzRangeFrom, hifzRangeTo]
  );

  const handleShareAyah = useCallback(
    async (surah: SurahMeta, item: QuranAyah) => {
      const cleanArabic = stripLeadingBismillah(item.arabic, surah.number, item.numberInSurah);
      const trans = prefs.script === 'latin' ? item.uzLatin : item.uzCyrillic;
      try {
        await Share.share({
          message: `${surah.uzName} surasi, ${item.numberInSurah}-oyat\n\n${cleanArabic}\n\n${trans}\n\n(Mavqit · Shayx Muhammad Sodiq tarjimasi)`,
        });
      } catch {
        // Dismissed
      }
    },
    [prefs.script]
  );

  const handleSelectSurahRow = useCallback(
    (surah: SurahMeta) => {
      void openSurah(surah);
    },
    [openSurah]
  );

  const handleSelectAyah = useCallback(
    (ayahNumberInSurah: number) => {
      if (!selectedSurah) return;
      saveLastRead(selectedSurah.number, ayahNumberInSurah);
    },
    [selectedSurah, saveLastRead]
  );

  const handleTogglePlayAyah = useCallback(
    (index: number, ayahNumberInSurah: number, isPlayingThis: boolean) => {
      if (!selectedSurah) return;
      saveLastRead(selectedSurah.number, ayahNumberInSurah);
      if (isPlayingThis) {
        quranPlayer.togglePlayPause();
      } else {
        void quranPlayer.playAyah(
          selectedSurah.number,
          selectedSurah.uzName,
          ayahs,
          index
        );
      }
    },
    [selectedSurah, ayahs, saveLastRead]
  );

  const handleKitobTapAyah = useCallback(
    (globalIndex: number, ayahNumberInSurah: number) => {
      if (!selectedSurah) return;
      saveLastRead(selectedSurah.number, ayahNumberInSurah);
      setSelectedKitobAyahNum((prev) =>
        prev === ayahNumberInSurah ? null : ayahNumberInSurah
      );
      if (playerState?.active && playerState.surahNumber === selectedSurah.number) {
        void quranPlayer.playAyah(
          selectedSurah.number,
          selectedSurah.uzName,
          ayahs,
          globalIndex
        );
      }
    },
    [selectedSurah, ayahs, saveLastRead, playerState?.active, playerState?.surahNumber]
  );

  const handleKitobPlayAyah = useCallback(
    (globalIndex: number, ayahNumberInSurah: number) => {
      if (!selectedSurah) return;
      const isPlayingThis = Boolean(
        playerState?.active &&
          playerState.surahNumber === selectedSurah.number &&
          playerState.ayahIndex === globalIndex
      );
      handleTogglePlayAyah(globalIndex, ayahNumberInSurah, isPlayingThis);
    },
    [selectedSurah, playerState?.active, playerState?.surahNumber, playerState?.ayahIndex, handleTogglePlayAyah]
  );

  const handleToggleBookmarkAyah = useCallback(
    (ayahNumberInSurah: number) => {
      if (!selectedSurah) return;
      toggleBookmark(selectedSurah.number, ayahNumberInSurah);
    },
    [selectedSurah, toggleBookmark]
  );

  const handleShareCurrentAyah = useCallback(
    (item: QuranAyah) => {
      if (!selectedSurah) return;
      void handleShareAyah(selectedSurah, item);
    },
    [selectedSurah, handleShareAyah]
  );

  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);
  const memorizedSet = useMemo(() => new Set(memorized), [memorized]);
  const memorizedCountBySurah = useMemo(() => {
    const map = new Map<number, number>();
    for (const key of memorized) {
      const parts = key.split(':');
      const surahNum = Number(parts[0]);
      if (Number.isFinite(surahNum) && surahNum > 0) {
        map.set(surahNum, (map.get(surahNum) ?? 0) + 1);
      }
    }
    return map;
  }, [memorized]);
  const mushafPages = useMemo(() => chunkMushafPages(ayahs), [ayahs]);

  const filteredSurahs = useMemo(() => {
    const q = normalizeSearch(query);
    return SURAHS.filter((s) => {
      if (showBookmarksOnly) {
        const hasBm = bookmarks.some((b) => b.startsWith(`${s.number}:`));
        if (!hasBm) return false;
      }
      if (!q) return true;
      return (
        String(s.number) === q ||
        normalizeSearch(s.uzName).includes(q) ||
        s.arabicName.includes(query.trim())
      );
    });
  }, [query, showBookmarksOnly, bookmarks]);

  const lastReadSurah = lastRead
    ? SURAHS.find((s) => s.number === lastRead.surahNumber) ?? null
    : null;

  const isPlayerVisible = Boolean(playerState?.active);

  const renderFloatingPlayer = () => {
    if (!playerState?.active) return null;
    const isSlowed = playerState.speed < 1.0;
    const sleepOn = playerState.sleepTimerMinutes > 0;
    const progressPct =
      playerState.totalAyahs > 0
        ? Math.min(100, Math.max(4, (playerState.ayahNumberInSurah / playerState.totalAyahs) * 100))
        : 4;
    const glassBorder = isDark ? 'rgba(153, 246, 228, 0.30)' : 'rgba(6, 95, 70, 0.24)';
    const accentText = isDark ? '#99F6E4' : '#065F46';

    return (
      <LinearGradient
        colors={
          isDark
            ? ['rgba(14, 34, 38, 0.90)', 'rgba(7, 16, 20, 0.92)']
            : ['rgba(255, 255, 255, 0.95)', 'rgba(236, 247, 244, 0.94)']
        }
        style={[
          styles.playerDock,
          {
            bottom: Math.max(88, insets.bottom + 80),
            borderColor: glassBorder,
          },
        ]}
      >
        <View
          pointerEvents="none"
          style={[
            styles.playerHighlight,
            {
              backgroundColor: isDark
                ? 'rgba(255, 255, 255, 0.20)'
                : 'rgba(255, 255, 255, 0.95)',
            },
          ]}
        />

        <View style={styles.playerTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.playerTitle, { color: colors.text }]} numberOfLines={1}>
              {playerState.surahName} · {playerState.ayahNumberInSurah}-oyat
            </Text>
            <Text style={[styles.playerSub, { color: accentText }]}>
              Mishary Alafasy {playerState.buffering ? '· Yuklanmoqda...' : `· ${playerState.ayahNumberInSurah}/${playerState.totalAyahs}`}
              {playerState.repeatCount === 0
                ? ` · 🔁 ∞ (${playerState.currentRepeat})`
                : playerState.repeatCount > 1
                  ? ` · 🔁 ${playerState.currentRepeat}/${playerState.repeatCount}`
                  : ''}
              {playerState.loopStartIndex !== null && playerState.loopEndIndex !== null
                ? ` (${playerState.loopStartIndex + 1}–${playerState.loopEndIndex + 1})`
                : ''}
              {sleepOn ? ` · 🌙 ${playerState.sleepTimerMinutes}d` : ''}
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              void Haptics.selectionAsync();
              quranPlayer.cycleSleepTimer();
            }}
            style={[
              styles.sleepBadge,
              {
                backgroundColor: sleepOn ? colors.goldSoft : 'transparent',
                borderColor: sleepOn ? colors.gold : glassBorder,
              },
            ]}
          >
            <Ionicons
              name={sleepOn ? 'moon' : 'moon-outline'}
              size={12}
              color={sleepOn ? colors.gold : colors.textMuted}
            />
            <Text
              style={[
                styles.sleepText,
                { color: sleepOn ? colors.goldText : colors.textMuted },
              ]}
            >
              {sleepOn ? `${playerState.sleepTimerMinutes}d` : 'Taymer'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              void Haptics.selectionAsync();
              quranPlayer.cycleSpeed();
            }}
            style={[
              styles.speedBadge,
              {
                backgroundColor: isSlowed ? colors.gold : isDark ? 'rgba(52,211,153,0.16)' : colors.goldSoft,
                borderColor: isSlowed ? colors.gold : glassBorder,
              },
            ]}
          >
            <Text
              style={[
                styles.speedText,
                { color: isSlowed ? '#050507' : accentText },
              ]}
            >
              {playerState.speed}x
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => quranPlayer.stop()}
            style={styles.playerCloseBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="close" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Emerald-to-Gold Ayah Progress Bar */}
        <View
          style={[
            styles.playerProgressTrack,
            { backgroundColor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(6,95,70,0.12)' },
          ]}
        >
          <LinearGradient
            colors={['#34D399', '#E5B94C']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.playerProgressFill, { width: `${progressPct}%` }]}
          />
        </View>

        <View style={styles.playerBottomRow}>
          <View style={styles.speedRow}>
            {PLAYBACK_SPEEDS.map((spd) => {
              const active = playerState.speed === spd;
              return (
                <TouchableOpacity
                  key={spd}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    quranPlayer.setSpeed(spd);
                  }}
                  style={[
                    styles.miniSpeedChip,
                    {
                      backgroundColor: active
                        ? isDark
                          ? 'rgba(52, 211, 153, 0.20)'
                          : colors.goldSoft
                        : 'transparent',
                      borderColor: active ? accentText : glassBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.miniSpeedText,
                      { color: active ? accentText : colors.textMuted },
                    ]}
                  >
                    {spd}x
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.transport}>
            <TouchableOpacity
              onPress={() => quranPlayer.playPrev()}
              disabled={playerState.ayahIndex <= 0}
              style={{ opacity: playerState.ayahIndex <= 0 ? 0.35 : 1 }}
            >
              <Ionicons name="play-skip-back" size={20} color={colors.goldText} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => quranPlayer.togglePlayPause()}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={['#6EE7B7', '#E5B94C']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.playPauseCircle}
              >
                <Ionicons
                  name={playerState.playing ? 'pause' : 'play'}
                  size={18}
                  color="#050507"
                />
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => quranPlayer.playNext()}
              disabled={playerState.ayahIndex + 1 >= playerState.totalAyahs}
              style={{
                opacity: playerState.ayahIndex + 1 >= playerState.totalAyahs ? 0.35 : 1,
              }}
            >
              <Ionicons name="play-skip-forward" size={20} color={colors.goldText} />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>
    );
  };

  if (selectedSurah) {
    const showBismillah = selectedSurah.number !== 1 && selectedSurah.number !== 9;
    const playingAyahIndexInSurah =
      playerState?.active && playerState.surahNumber === selectedSurah.number
        ? playerState.ayahIndex
        : null;

    return (
      <View style={[styles.root, { backgroundColor: readerPalette.outerBg }]}>
        <View
          style={[
            styles.readerTop,
            {
              paddingTop: insets.top + 10,
              backgroundColor: colors.bg,
              borderBottomColor: colors.border,
            },
          ]}
        >
          <View style={styles.readerHeaderRow}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setSelectedSurah(null)}
              style={[styles.backPill, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <Ionicons name="chevron-back" size={16} color={colors.gold} />
              <Text style={[styles.backText, { color: colors.goldText }]}>Suralar</Text>
            </TouchableOpacity>

            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={[styles.readerTitle, { color: colors.text }]} numberOfLines={1}>
                {selectedSurah.number}. {selectedSurah.uzName}
              </Text>
              <Text style={[styles.readerSub, { color: colors.textMuted }]}>
                {selectedSurah.revelationType} · {selectedSurah.ayahCount} oyat
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.82}
              disabled={ayahs.length === 0}
              onPress={() => {
                if (ayahs.length === 0) return;
                if (prefs.viewMode === 'yodlash') {
                  const startIdx = Math.max(0, Math.min(ayahs.length - 1, hifzRangeFrom - 1));
                  const endIdx = Math.max(startIdx, Math.min(ayahs.length - 1, hifzRangeTo - 1));
                  void quranPlayer.playAyah(
                    selectedSurah.number,
                    selectedSurah.uzName,
                    ayahs,
                    startIdx,
                    { repeatCount: hifzRepeat, startIndex: startIdx, endIndex: endIdx }
                  );
                  saveLastRead(selectedSurah.number, ayahs[startIdx].numberInSurah);
                } else {
                  quranPlayer.clearHifzLoop();
                  void quranPlayer.playAyah(selectedSurah.number, selectedSurah.uzName, ayahs, 0);
                  saveLastRead(selectedSurah.number, 1);
                }
              }}
              style={[styles.listenAllBtn, { backgroundColor: colors.gold }]}
            >
              <Ionicons name="play" size={14} color="#050507" />
              <Text style={styles.listenAllText}>Tinglash</Text>
            </TouchableOpacity>
          </View>

          {/* 3-Mode Segmented Control: Kitob | Oyatlar | Yodlash */}
          <View
            style={[
              styles.modeSegment,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => {
                void Haptics.selectionAsync();
                quranPlayer.clearHifzLoop();
                updatePrefs({ viewMode: 'kitob' });
              }}
              style={[
                styles.modeSegBtn,
                prefs.viewMode === 'kitob' && {
                  backgroundColor: colors.goldSoft,
                  borderColor: colors.gold,
                  borderWidth: 1,
                },
              ]}
            >
              <Ionicons
                name="book-outline"
                size={14}
                color={prefs.viewMode === 'kitob' ? colors.goldText : colors.textMuted}
              />
              <Text
                numberOfLines={1}
                style={[
                  styles.modeSegText,
                  { color: prefs.viewMode === 'kitob' ? colors.goldText : colors.textMuted },
                ]}
              >
                Kitob
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => {
                void Haptics.selectionAsync();
                quranPlayer.clearHifzLoop();
                updatePrefs({ viewMode: 'oyatlar' });
              }}
              style={[
                styles.modeSegBtn,
                prefs.viewMode === 'oyatlar' && {
                  backgroundColor: colors.goldSoft,
                  borderColor: colors.gold,
                  borderWidth: 1,
                },
              ]}
            >
              <Ionicons
                name="list-outline"
                size={14}
                color={prefs.viewMode === 'oyatlar' ? colors.goldText : colors.textMuted}
              />
              <Text
                numberOfLines={1}
                style={[
                  styles.modeSegText,
                  { color: prefs.viewMode === 'oyatlar' ? colors.goldText : colors.textMuted },
                ]}
              >
                Oyatlar
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => {
                void Haptics.selectionAsync();
                updatePrefs({ viewMode: 'yodlash' });
                if (playerState?.active && playerState.surahNumber === selectedSurah.number) {
                  quranPlayer.setHifzLoop(hifzRepeat, hifzRangeFrom - 1, hifzRangeTo - 1);
                }
              }}
              style={[
                styles.modeSegBtn,
                prefs.viewMode === 'yodlash' && {
                  backgroundColor: isDark
                    ? 'rgba(52, 211, 153, 0.16)'
                    : 'rgba(5, 150, 105, 0.12)',
                  borderColor: isDark ? '#34D399' : '#059669',
                  borderWidth: 1,
                },
              ]}
            >
              <Ionicons
                name="repeat-outline"
                size={14}
                color={
                  prefs.viewMode === 'yodlash'
                    ? isDark
                      ? '#34D399'
                      : '#059669'
                    : colors.textMuted
                }
              />
              <Text
                numberOfLines={1}
                style={[
                  styles.modeSegText,
                  {
                    color:
                      prefs.viewMode === 'yodlash'
                        ? isDark
                          ? '#34D399'
                          : '#059669'
                        : colors.textMuted,
                  },
                ]}
              >
                Yodlash
              </Text>
            </TouchableOpacity>
          </View>

          {/* Compact Reader Controls */}
          <View style={styles.toolbarRow}>
            <View style={styles.leftTools}>
              <TouchableOpacity
                onPress={() => updatePrefs({ paperLight: !prefs.paperLight })}
                style={[
                  styles.toolChip,
                  styles.paperChip,
                  {
                    backgroundColor: prefs.paperLight ? '#FCF9F0' : colors.surface,
                    borderColor: prefs.paperLight ? '#9A6E14' : colors.border,
                  },
                ]}
              >
                <Ionicons
                  name={prefs.paperLight ? 'sunny' : 'moon'}
                  size={13}
                  color={prefs.paperLight ? '#9A6E14' : colors.gold}
                />
                <Text
                  style={[
                    styles.toolChipText,
                    { color: prefs.paperLight ? '#111111' : colors.goldText },
                  ]}
                >
                  {prefs.paperLight ? 'Oq qog‘oz' : 'Tungi'}
                </Text>
              </TouchableOpacity>

              {(prefs.viewMode === 'oyatlar' || prefs.viewMode === 'yodlash') && (
                <>
                  <TouchableOpacity
                    onPress={() =>
                      updatePrefs({ script: prefs.script === 'latin' ? 'cyrillic' : 'latin' })
                    }
                    style={[
                      styles.toolChip,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                  >
                    <Text style={[styles.toolChipText, { color: colors.goldText }]}>
                      {prefs.script === 'latin' ? 'Lotin' : 'Кирилл'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => updatePrefs({ showTranslation: !prefs.showTranslation })}
                    style={[
                      styles.toolChip,
                      {
                        backgroundColor: prefs.showTranslation ? colors.goldSoft : colors.surface,
                        borderColor: prefs.showTranslation ? colors.gold : colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.toolChipText, { color: colors.goldText }]}>
                      Tarjima
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </View>

            <View style={styles.fontPair}>
              <TouchableOpacity
                onPress={() =>
                  updatePrefs({
                    fontScale: Math.max(0.85, Math.round((prefs.fontScale - 0.1) * 100) / 100),
                  })
                }
                style={[styles.toolChip, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <Text style={[styles.toolChipText, { color: colors.goldText }]}>A-</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() =>
                  updatePrefs({
                    fontScale: Math.min(1.5, Math.round((prefs.fontScale + 0.1) * 100) / 100),
                  })
                }
                style={[styles.toolChip, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <Text style={[styles.toolChipText, { color: colors.goldText }]}>A+</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Compact Hifz Control Panel */}
          {prefs.viewMode === 'yodlash' && ayahs.length > 0 && (() => {
            const emerald = isDark ? '#34D399' : '#059669';
            const emeraldSoft = isDark
              ? 'rgba(52, 211, 153, 0.16)'
              : 'rgba(5, 150, 105, 0.12)';
            const memorizedInSurah = memorizedCountBySurah.get(selectedSurah.number) ?? 0;

            return (
              <View
                style={[
                  styles.hifzPanel,
                  {
                    backgroundColor: isDark
                      ? 'rgba(10, 26, 22, 0.85)'
                      : 'rgba(5, 150, 105, 0.05)',
                    borderColor: isDark
                      ? 'rgba(52, 211, 153, 0.28)'
                      : 'rgba(5, 150, 105, 0.22)',
                  },
                ]}
              >
                {/* Row 1: Takror */}
                <View style={styles.hifzCtrlRow}>
                  <Text style={[styles.hifzCtrlLabel, { color: colors.textMuted }]}>Takror</Text>
                  <View style={styles.hifzChipsWrap}>
                    {HIFZ_REPEAT_OPTIONS.map((opt) => {
                      const active = hifzRepeat === opt;
                      return (
                        <TouchableOpacity
                          key={opt}
                          activeOpacity={0.8}
                          onPress={() => {
                            void Haptics.selectionAsync();
                            setHifzRepeat(opt);
                          }}
                          style={[
                            styles.hifzChip,
                            {
                              backgroundColor: active ? emeraldSoft : colors.surface,
                              borderColor: active ? emerald : colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.hifzChipText,
                              { color: active ? emerald : colors.textMuted },
                            ]}
                          >
                            {opt === 0 ? '∞' : `${opt}×`}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* Row 2: Ko‘rinish */}
                <View style={styles.hifzCtrlRow}>
                  <Text style={[styles.hifzCtrlLabel, { color: colors.textMuted }]}>Ko‘rinish</Text>
                  <View style={styles.hifzChipsWrap}>
                    {(
                      [
                        { key: 'open', label: 'Ochiq' },
                        { key: 'first', label: 'Bosh so‘z' },
                        { key: 'hide', label: 'Yashirin' },
                      ] as const
                    ).map((opt) => {
                      const active = hifzVis === opt.key;
                      return (
                        <TouchableOpacity
                          key={opt.key}
                          activeOpacity={0.8}
                          onPress={() => {
                            void Haptics.selectionAsync();
                            setHifzVis(opt.key);
                            setHifzRevealed({});
                          }}
                          style={[
                            styles.hifzChip,
                            {
                              backgroundColor: active ? emeraldSoft : colors.surface,
                              borderColor: active ? emerald : colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.hifzChipText,
                              { color: active ? emerald : colors.textMuted },
                            ]}
                          >
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* Row 3: Oraliq (A–B) + Progress */}
                <View style={[styles.hifzCtrlRow, { justifyContent: 'space-between' }]}>
                  <View style={styles.hifzRangeGroup}>
                    <Text style={[styles.hifzCtrlLabel, { color: colors.textMuted }]}>Oraliq</Text>
                    <View
                      style={[
                        styles.hifzStepper,
                        { backgroundColor: colors.surface, borderColor: colors.border },
                      ]}
                    >
                      <TouchableOpacity
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                        onPress={() => {
                          void Haptics.selectionAsync();
                          setHifzRangeFrom((f) => Math.max(1, f - 1));
                        }}
                      >
                        <Text style={[styles.hifzStepBtn, { color: emerald }]}>−</Text>
                      </TouchableOpacity>
                      <Text style={[styles.hifzStepVal, { color: colors.text }]}>
                        {hifzRangeFrom}
                      </Text>
                      <TouchableOpacity
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                        onPress={() => {
                          void Haptics.selectionAsync();
                          setHifzRangeFrom((f) => Math.min(hifzRangeTo, f + 1));
                        }}
                      >
                        <Text style={[styles.hifzStepBtn, { color: emerald }]}>+</Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={[styles.hifzDash, { color: colors.textMuted }]}>—</Text>
                    <View
                      style={[
                        styles.hifzStepper,
                        { backgroundColor: colors.surface, borderColor: colors.border },
                      ]}
                    >
                      <TouchableOpacity
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                        onPress={() => {
                          void Haptics.selectionAsync();
                          setHifzRangeTo((t) => Math.max(hifzRangeFrom, t - 1));
                        }}
                      >
                        <Text style={[styles.hifzStepBtn, { color: emerald }]}>−</Text>
                      </TouchableOpacity>
                      <Text style={[styles.hifzStepVal, { color: colors.text }]}>
                        {hifzRangeTo}
                      </Text>
                      <TouchableOpacity
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                        onPress={() => {
                          void Haptics.selectionAsync();
                          setHifzRangeTo((t) => Math.min(selectedSurah.ayahCount, t + 1));
                        }}
                      >
                        <Text style={[styles.hifzStepBtn, { color: emerald }]}>+</Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.hifzProgressPill,
                      { backgroundColor: emeraldSoft, borderColor: emerald },
                    ]}
                  >
                    <Text style={[styles.hifzProgressPillText, { color: emerald }]}>
                      {memorizedInSurah}/{selectedSurah.ayahCount} ✓
                    </Text>
                  </View>
                </View>
              </View>
            );
          })()}
        </View>

        {loading ? (
          <View style={styles.centerWrap}>
            <ActivityIndicator size="large" color={readerPalette.gold} />
            <Text style={[styles.loadingText, { color: readerPalette.muted }]}>
              {selectedSurah.uzName} surasi yuklanmoqda...
            </Text>
          </View>
        ) : error ? (
          <View style={styles.centerWrap}>
            <Ionicons name="cloud-offline-outline" size={40} color={readerPalette.muted} />
            <Text style={[styles.errorText, { color: readerPalette.muted }]}>{error}</Text>
            <TouchableOpacity
              onPress={() => void openSurah(selectedSurah)}
              style={[styles.retryBtn, { backgroundColor: colors.gold }]}
            >
              <Text style={styles.retryBtnText}>Qayta urinish</Text>
            </TouchableOpacity>
          </View>
        ) : prefs.viewMode === 'kitob' ? (
          <FlatList
            data={mushafPages}
            keyExtractor={(item) => `p-${item.pageIndex}`}
            initialNumToRender={3}
            maxToRenderPerBatch={3}
            windowSize={5}
            contentContainerStyle={{
              paddingHorizontal: 12,
              paddingTop: 12,
              paddingBottom: (isPlayerVisible ? 205 : 112) + insets.bottom,
            }}
            renderItem={({ item }) => (
              <MushafPageCard
                page={item}
                totalPages={mushafPages.length}
                surah={selectedSurah}
                showHeaderBanner={item.pageIndex === 0}
                showBismillah={item.pageIndex === 0 && showBismillah}
                playingAyahIndex={playingAyahIndexInSurah}
                selectedAyahNum={selectedKitobAyahNum}
                isAudioPlaying={Boolean(playerState?.playing)}
                bookmarkSet={bookmarkSet}
                fontScale={prefs.fontScale}
                palette={readerPalette}
                onTapAyah={handleKitobTapAyah}
                onPlayAyah={handleKitobPlayAyah}
                onToggleBookmark={handleToggleBookmarkAyah}
                onShareAyah={handleShareCurrentAyah}
              />
            )}
          />
        ) : prefs.viewMode === 'yodlash' ? (
          <FlatList
            ref={listRef}
            data={ayahs}
            keyExtractor={(item) => `h-${item.number}`}
            onScrollToIndexFailed={() => {}}
            initialNumToRender={12}
            maxToRenderPerBatch={10}
            windowSize={7}
            contentContainerStyle={{
              paddingHorizontal: 14,
              paddingTop: 12,
              paddingBottom: (isPlayerVisible ? 205 : 112) + insets.bottom,
            }}
            ListHeaderComponent={
              showBismillah ? (
                <View
                  style={[
                    styles.bismillahCard,
                    { backgroundColor: readerPalette.badgeBg, borderColor: readerPalette.innerBorder },
                  ]}
                >
                  <Text style={[styles.bismillahText, { color: readerPalette.arabic }]}>
                    بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                  </Text>
                </View>
              ) : undefined
            }
            renderItem={({ item, index }) => {
              const isPlayingThis = playingAyahIndexInSurah === index;
              const isMem = memorizedSet.has(`${selectedSurah.number}:${item.numberInSurah}`);
              const inRange =
                item.numberInSurah >= hifzRangeFrom && item.numberInSurah <= hifzRangeTo;
              return (
                <HifzAyahRow
                  item={item}
                  index={index}
                  surahNumber={selectedSurah.number}
                  inRange={inRange}
                  isPlayingThis={isPlayingThis}
                  isAudioPlaying={Boolean(playerState?.playing)}
                  currentRepeat={playerState?.currentRepeat ?? 1}
                  repeatCount={playerState?.repeatCount ?? hifzRepeat}
                  isMemorized={isMem}
                  visMode={hifzVis}
                  isRevealed={Boolean(hifzRevealed[item.numberInSurah])}
                  script={prefs.script}
                  showTranslation={prefs.showTranslation}
                  fontScale={prefs.fontScale}
                  palette={readerPalette}
                  isDark={isDark}
                  onTogglePlay={handleToggleHifzPlayAyah}
                  onToggleReveal={handleToggleHifzReveal}
                  onToggleMemorized={handleToggleHifzMemorized}
                />
              );
            }}
          />
        ) : (
          <FlatList
            ref={listRef}
            data={ayahs}
            keyExtractor={(item) => String(item.number)}
            onScrollToIndexFailed={() => {}}
            initialNumToRender={12}
            maxToRenderPerBatch={10}
            windowSize={7}
            contentContainerStyle={{
              paddingHorizontal: 14,
              paddingTop: 12,
              paddingBottom: (isPlayerVisible ? 205 : 112) + insets.bottom,
            }}
            ListHeaderComponent={
              showBismillah ? (
                <View
                  style={[
                    styles.bismillahCard,
                    { backgroundColor: readerPalette.badgeBg, borderColor: readerPalette.innerBorder },
                  ]}
                >
                  <Text style={[styles.bismillahText, { color: readerPalette.arabic }]}>
                    بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                  </Text>
                </View>
              ) : undefined
            }
            renderItem={({ item, index }) => {
              const isPlayingThis = playingAyahIndexInSurah === index;
              const isBm = bookmarkSet.has(`${selectedSurah.number}:${item.numberInSurah}`);
              return (
                <AyahRowItem
                  item={item}
                  index={index}
                  surahNumber={selectedSurah.number}
                  isPlayingThis={isPlayingThis}
                  isAudioPlaying={Boolean(playerState?.playing)}
                  isBookmarked={isBm}
                  script={prefs.script}
                  showTranslation={prefs.showTranslation}
                  fontScale={prefs.fontScale}
                  palette={readerPalette}
                  onSelectAyah={handleSelectAyah}
                  onTogglePlay={handleTogglePlayAyah}
                  onToggleBookmark={handleToggleBookmarkAyah}
                  onShare={handleShareCurrentAyah}
                />
              );
            }}
          />
        )}

        {renderFloatingPlayer()}
      </View>
    );
  }

  const shishaActiveBg = isDark ? 'rgba(52, 211, 153, 0.18)' : 'rgba(6, 95, 70, 0.12)';
  const shishaActiveBorder = isDark ? 'rgba(153, 246, 228, 0.45)' : 'rgba(6, 95, 70, 0.35)';
  const shishaAccent = isDark ? '#99F6E4' : '#065F46';

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <View style={[styles.topArea, { paddingTop: insets.top + 14 }]}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={[styles.title, { color: colors.text }]}>
              {section === 'muallim' ? 'Muallimi soniy' : 'Qur’on'}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]} numberOfLines={1}>
              {section === 'muallim'
                ? 'Arab alifbosi · 10 dars · Tajvid qoidalari'
                : '114 sura · Shayx Muhammad Sodiq tarjimasi'}
            </Text>
          </View>
          {section === 'quran' && (
            <View style={styles.headerActions}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => void handleDownloadEssentials()}
                disabled={downloadingOffline}
                style={[
                  styles.offlineBtn,
                  {
                    backgroundColor:
                      offlineCachedCount >= ESSENTIAL_OFFLINE_SURAHS.length
                        ? isDark
                          ? 'rgba(52, 211, 153, 0.16)'
                          : 'rgba(6, 95, 70, 0.10)'
                        : colors.surface,
                    borderColor:
                      offlineCachedCount >= ESSENTIAL_OFFLINE_SURAHS.length
                        ? '#34D399'
                        : colors.border,
                  },
                ]}
              >
                <Ionicons
                  name={
                    offlineCachedCount >= ESSENTIAL_OFFLINE_SURAHS.length
                      ? 'checkmark-circle'
                      : 'cloud-download-outline'
                  }
                  size={14}
                  color={
                    offlineCachedCount >= ESSENTIAL_OFFLINE_SURAHS.length
                      ? '#34D399'
                      : colors.gold
                  }
                />
                {downloadingOffline && (
                  <Text style={[styles.bmFilterText, { color: colors.goldText }]}>
                    {offlineProgress}
                  </Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setKhatmModalVisible(true)}
                style={[
                  styles.khatmBtn,
                  {
                    backgroundColor: isDark ? '#1D1A12' : colors.goldSoft,
                    borderColor: colors.gold,
                  },
                ]}
              >
                <Ionicons name="ribbon-outline" size={14} color={colors.gold} />
                <Text style={[styles.bmFilterText, { color: colors.goldText }]}>
                  {khatmDoneCount > 0 ? `Xatm · ${khatmDoneCount}/30` : 'Xatm'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setShowBookmarksOnly((v) => !v)}
                style={[
                  styles.bmFilterBtn,
                  {
                    backgroundColor: showBookmarksOnly ? colors.goldSoft : colors.surface,
                    borderColor: showBookmarksOnly ? colors.gold : colors.border,
                  },
                ]}
              >
                <Ionicons
                  name={showBookmarksOnly ? 'bookmark' : 'bookmark-outline'}
                  size={15}
                  color={colors.gold}
                />
                <Text style={[styles.bmFilterText, { color: colors.goldText }]}>
                  {bookmarks.length}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Top Shisha Segmented Control: Qur’on | Muallimi soniy */}
        <View
          style={[
            styles.sectionSegment,
            {
              backgroundColor: isDark ? 'rgba(10, 24, 28, 0.85)' : colors.surface,
              borderColor: isDark ? 'rgba(153, 246, 228, 0.18)' : colors.border,
            },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={() => {
              void Haptics.selectionAsync();
              setSection('quran');
            }}
            style={[
              styles.sectionSegBtn,
              section === 'quran' && {
                backgroundColor: shishaActiveBg,
                borderColor: shishaActiveBorder,
                borderWidth: 1,
              },
            ]}
          >
            <Ionicons
              name="book-outline"
              size={14}
              color={section === 'quran' ? shishaAccent : colors.textMuted}
            />
            <Text
              style={[
                styles.sectionSegText,
                { color: section === 'quran' ? shishaAccent : colors.textMuted },
              ]}
            >
              Qur’on
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={() => {
              void Haptics.selectionAsync();
              quranPlayer.stop();
              setSection('muallim');
            }}
            style={[
              styles.sectionSegBtn,
              section === 'muallim' && {
                backgroundColor: shishaActiveBg,
                borderColor: shishaActiveBorder,
                borderWidth: 1,
              },
            ]}
          >
            <Ionicons
              name="school-outline"
              size={14}
              color={section === 'muallim' ? shishaAccent : colors.textMuted}
            />
            <Text
              style={[
                styles.sectionSegText,
                { color: section === 'muallim' ? shishaAccent : colors.textMuted },
              ]}
            >
              Muallimi soniy
            </Text>
          </TouchableOpacity>
        </View>

        {section === 'quran' && (
          <View
            style={[
              styles.searchWrap,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="search" size={17} color={colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Sura nomi yoki raqami (masalan: Yosin, 36)..."
              placeholderTextColor={colors.textMuted}
              style={[styles.searchInput, { color: colors.text }]}
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={17} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      {section === 'muallim' ? (
        <MuallimiSoniyPanel />
      ) : (
        <>
          <FlatList
            data={filteredSurahs}
            keyExtractor={(item) => String(item.number)}
            initialNumToRender={12}
            maxToRenderPerBatch={10}
            windowSize={7}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingBottom: (isPlayerVisible ? 205 : 112) + insets.bottom,
            }}
            ListHeaderComponent={
              !query.trim() && !showBookmarksOnly && lastReadSurah ? (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => void openSurah(lastReadSurah, lastRead?.ayahNumberInSurah)}
                  style={[
                    styles.lastReadCard,
                    { backgroundColor: colors.goldSoft, borderColor: colors.gold },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.lastReadLabel, { color: colors.goldText }]}>
                      Davom ettirish
                    </Text>
                    <Text style={[styles.lastReadTitle, { color: colors.text }]}>
                      {lastReadSurah.number}. {lastReadSurah.uzName} · {lastRead?.ayahNumberInSurah}-oyat
                    </Text>
                  </View>
                  <Text style={[styles.lastReadArabic, { color: colors.goldText }]}>
                    {lastReadSurah.arabicName}
                  </Text>
                  <Ionicons name="chevron-forward" size={19} color={colors.gold} />
                </TouchableOpacity>
              ) : undefined
            }
            ListEmptyComponent={
              <View style={styles.centerWrap}>
                <Ionicons name="book-outline" size={38} color={colors.textMuted} />
                <Text style={[styles.loadingText, { color: colors.textMuted }]}>
                  {showBookmarksOnly
                    ? 'Hali xatcho‘p qo‘yilgan oyat yo‘q.'
                    : 'Sura topilmadi.'}
                </Text>
              </View>
            }
            renderItem={({ item }) => (
              <SurahRowItem
                item={item}
                memorizedCount={memorizedCountBySurah.get(item.number) ?? 0}
                surfaceColor={colors.surface}
                borderColor={colors.border}
                goldSoftColor={colors.goldSoft}
                goldTextColor={colors.goldText}
                textColor={colors.text}
                textMutedColor={colors.textMuted}
                onPress={handleSelectSurahRow}
              />
            )}
          />

          {renderFloatingPlayer()}
          <QuranKhatmModal
            visible={khatmModalVisible}
            onClose={() => setKhatmModalVisible(false)}
            onProgressChange={setKhatmDoneCount}
          />
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  topArea: {
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: { fontSize: 22, fontWeight: '800' },
  subtitle: { fontSize: 12, marginTop: 2 },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  khatmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 99,
    borderWidth: 1,
  },
  offlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 99,
    borderWidth: 1,
  },
  bmFilterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1,
  },
  bmFilterText: { fontSize: 12.5, fontWeight: '800', fontVariant: ['tabular-nums'] },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  sectionSegment: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    padding: 4,
    gap: 5,
    marginBottom: 10,
  },
  sectionSegBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 10,
  },
  sectionSegText: {
    fontSize: 13,
    fontWeight: '800',
  },
  searchInput: { flex: 1, fontSize: 13.5 },
  lastReadCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1.4,
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginBottom: 12,
    gap: 10,
  },
  lastReadLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  lastReadTitle: { fontSize: 15, fontWeight: '700', marginTop: 2 },
  lastReadArabic: {
    fontFamily: 'UthmanicHafs',
    fontWeight: 'normal',
    fontSize: 22,
    includeFontPadding: true,
  },
  surahRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    marginBottom: 8,
  },
  surahNumBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  surahNumText: { fontSize: 13.5, fontWeight: '800', fontVariant: ['tabular-nums'] },
  surahUzName: { fontSize: 15.5, fontWeight: '700' },
  surahMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 1,
    flexWrap: 'wrap',
  },
  surahMeta: { fontSize: 11.5 },
  surahHifzBadge: {
    backgroundColor: 'rgba(52, 211, 153, 0.16)',
    borderColor: 'rgba(52, 211, 153, 0.42)',
    borderWidth: 0.8,
    borderRadius: 99,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  surahHifzBadgeText: {
    color: '#34D399',
    fontSize: 10.5,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  surahArabic: {
    fontFamily: 'UthmanicHafs',
    fontWeight: 'normal',
    fontSize: 24,
    includeFontPadding: true,
  },
  readerTop: {
    paddingHorizontal: 14,
    paddingBottom: 9,
    borderBottomWidth: 1,
  },
  readerHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1,
  },
  backText: { fontSize: 12, fontWeight: '700' },
  readerTitle: { fontSize: 16, fontWeight: '800' },
  readerSub: { fontSize: 11 },
  listenAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 99,
  },
  listenAllText: { color: '#050507', fontSize: 12, fontWeight: '800' },
  modeSegment: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    gap: 5,
    marginTop: 9,
  },
  modeSegBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 7,
    paddingHorizontal: 4,
    borderRadius: 9,
  },
  modeSegText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  hifzPanel: {
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 7,
  },
  hifzCtrlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  hifzCtrlLabel: {
    fontSize: 11,
    fontWeight: '700',
    minWidth: 50,
  },
  hifzChipsWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexWrap: 'wrap',
    flex: 1,
  },
  hifzChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  hifzChipText: {
    fontSize: 11.5,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  hifzRangeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  hifzStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  hifzStepBtn: {
    fontSize: 14,
    fontWeight: '800',
    paddingHorizontal: 2,
  },
  hifzStepVal: {
    fontSize: 12,
    fontWeight: '800',
    minWidth: 18,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  hifzDash: {
    fontSize: 12,
    fontWeight: '700',
  },
  hifzProgressPill: {
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 99,
    borderWidth: 1,
  },
  hifzProgressPillText: {
    fontSize: 11,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  hifzHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flexShrink: 1,
  },
  hifzRepeatBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 99,
    borderWidth: 1,
  },
  hifzRepeatBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  hifzMarkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderRadius: 99,
    borderWidth: 1,
  },
  hifzMarkBtnText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  hifzFirstWordWrap: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    paddingVertical: 4,
  },
  hifzFirstWordText: {
    fontFamily: 'UthmanicHafs',
    fontWeight: 'normal',
    writingDirection: 'rtl',
    includeFontPadding: true,
  },
  hifzMaskPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  hifzMaskPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  hifzHiddenBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 18,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  hifzHiddenBoxText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  hifzHideHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 6,
  },
  hifzHideHintText: {
    fontSize: 11,
    fontWeight: '600',
  },
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    gap: 6,
  },
  leftTools: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  toolChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 9,
    borderWidth: 1,
  },
  paperChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  toolChipText: { fontSize: 11.5, fontWeight: '700' },
  fontPair: { flexDirection: 'row', gap: 5 },
  bismillahCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
    marginBottom: 12,
  },
  bismillahText: {
    fontFamily: 'UthmanicHafs',
    fontWeight: 'normal',
    fontSize: 28,
    lineHeight: 50,
    includeFontPadding: true,
    textAlign: 'center',
  },
  ayahCard: {
    borderRadius: 18,
    padding: 15,
    marginBottom: 11,
  },
  ayahTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  ayahNumPill: {
    minWidth: 30,
    height: 26,
    borderRadius: 13,
    paddingHorizontal: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ayahNumText: { fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  ayahActions: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  ayahArabic: {
    fontFamily: 'UthmanicHafs',
    fontWeight: 'normal',
    textAlign: 'right',
    writingDirection: 'rtl',
    includeFontPadding: true,
    marginBottom: 10,
  },
  ayahMedallion: {
    fontFamily: 'UthmanicHafs',
    fontWeight: 'normal',
    includeFontPadding: true,
  },
  ayahTranslation: {
    fontWeight: '400',
  },
  // Kitob (Mushaf) Page Styles
  mushafOuterFrame: {
    borderRadius: 16,
    borderWidth: 1.4,
    padding: 4,
    marginBottom: 14,
  },
  mushafInnerFrame: {
    borderRadius: 12,
    borderWidth: 0.8,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 10,
  },
  surahBanner: {
    borderWidth: 1.2,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    marginBottom: 10,
  },
  surahBannerArabic: {
    fontFamily: 'UthmanicHafs',
    fontWeight: 'normal',
    fontSize: 28,
    lineHeight: 46,
    includeFontPadding: true,
  },
  surahBannerSub: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 1,
  },
  mushafBismillah: {
    fontFamily: 'UthmanicHafs',
    fontWeight: 'normal',
    fontSize: 27,
    lineHeight: 48,
    textAlign: 'center',
    includeFontPadding: true,
    marginBottom: 8,
  },
  quickActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 10,
  },
  quickActionLabel: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  quickActionBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  quickActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 99,
  },
  quickActionPillText: {
    color: '#050507',
    fontSize: 11.5,
    fontWeight: '800',
  },
  mushafText: {
    fontFamily: 'UthmanicHafs',
    fontWeight: 'normal',
    textAlign: 'justify',
    writingDirection: 'rtl',
    includeFontPadding: true,
    paddingBottom: 6,
  },
  mushafFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 0.8,
    marginTop: 10,
    paddingTop: 7,
  },
  mushafFooterText: {
    fontSize: 11.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  centerWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 24,
    gap: 10,
  },
  loadingText: { fontSize: 13.5, textAlign: 'center' },
  errorText: { fontSize: 14, textAlign: 'center' },
  retryBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 99,
    marginTop: 6,
  },
  retryBtnText: { color: '#050507', fontWeight: '800', fontSize: 13.5 },
  playerDock: {
    position: 'absolute',
    left: 14,
    right: 14,
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    overflow: 'hidden',
    elevation: 18,
    shadowColor: '#000000',
    shadowOpacity: 0.5,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
  },
  playerHighlight: {
    position: 'absolute',
    top: 0,
    left: 24,
    right: 24,
    height: 1,
  },
  playerProgressTrack: {
    width: '100%',
    height: 3,
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: 8,
  },
  playerProgressFill: {
    height: '100%',
    borderRadius: 2,
  },
  sleepBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 99,
    borderWidth: 1,
  },
  sleepText: {
    fontSize: 11,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  playerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  playerTitle: { fontSize: 13.5, fontWeight: '800' },
  playerSub: { fontSize: 11, marginTop: 1 },
  speedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 99,
    borderWidth: 1,
  },
  speedText: { fontSize: 11.5, fontWeight: '800', fontVariant: ['tabular-nums'] },
  playerCloseBtn: { padding: 4 },
  playerBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    gap: 8,
  },
  speedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  miniSpeedChip: {
    paddingHorizontal: 7,
    paddingVertical: 3.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  miniSpeedText: { fontSize: 11, fontWeight: '700', fontVariant: ['tabular-nums'] },
  transport: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  playPauseCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
