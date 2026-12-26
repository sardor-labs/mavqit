import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { SURAHS, SurahMeta } from '../data/surahs';
import { fetchSurahDetail, QuranAyah } from '../services/quranApi';
import {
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
}

const DEFAULT_PREFS: QuranPrefs = {
  script: 'latin',
  showTranslation: true,
  fontScale: 1.0,
};

function normalizeSearch(s: string): string {
  return s
    .toLowerCase()
    .replace(/['‘’`ʻʼ´]/g, '')
    .trim();
}

interface SurahRowItemProps {
  item: SurahMeta;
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
        <Text style={[styles.surahMeta, { color: textMutedColor }]}>
          {item.revelationType} · {item.ayahCount} oyat
        </Text>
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
  isPlayingThis: boolean;
  isAudioPlaying: boolean;
  isBookmarked: boolean;
  script: 'latin' | 'cyrillic';
  showTranslation: boolean;
  fontScale: number;
  surfaceColor: string;
  borderColor: string;
  goldColor: string;
  goldSoftColor: string;
  goldTextColor: string;
  textColor: string;
  textMutedColor: string;
  onSelectAyah: (ayahNumberInSurah: number) => void;
  onTogglePlay: (index: number, ayahNumberInSurah: number, isPlayingThis: boolean) => void;
  onToggleBookmark: (ayahNumberInSurah: number) => void;
  onShare: (item: QuranAyah) => void;
}

const AyahRowItem = memo<AyahRowItemProps>(
  ({
    item,
    index,
    isPlayingThis,
    isAudioPlaying,
    isBookmarked,
    script,
    showTranslation,
    fontScale,
    surfaceColor,
    borderColor,
    goldColor,
    goldSoftColor,
    goldTextColor,
    textColor,
    textMutedColor,
    onSelectAyah,
    onTogglePlay,
    onToggleBookmark,
    onShare,
  }) => {
    const translation = script === 'latin' ? item.uzLatin : item.uzCyrillic;
    return (
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => onSelectAyah(item.numberInSurah)}
        style={[
          styles.ayahCard,
          {
            backgroundColor: isPlayingThis ? goldSoftColor : surfaceColor,
            borderColor: isPlayingThis ? goldColor : borderColor,
            borderWidth: isPlayingThis ? 1.5 : 1,
          },
        ]}
      >
        <View style={styles.ayahTop}>
          <View style={[styles.ayahNumPill, { backgroundColor: goldSoftColor }]}>
            <Text style={[styles.ayahNumText, { color: goldTextColor }]}>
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
                color={goldColor}
              />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onToggleBookmark(item.numberInSurah)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons
                name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
                size={20}
                color={isBookmarked ? goldColor : textMutedColor}
              />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onShare(item)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="share-outline" size={19} color={textMutedColor} />
            </TouchableOpacity>
          </View>
        </View>

        <Text
          style={[
            styles.ayahArabic,
            {
              color: textColor,
              fontSize: Math.round(25 * fontScale),
              lineHeight: Math.round(46 * fontScale),
            },
          ]}
        >
          {item.arabic}
        </Text>

        {showTranslation && translation ? (
          <Text
            style={[
              styles.ayahTranslation,
              {
                color: textMutedColor,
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

export const QuranScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();

  const [query, setQuery] = useState('');
  const [selectedSurah, setSelectedSurah] = useState<SurahMeta | null>(null);
  const [ayahs, setAyahs] = useState<QuranAyah[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRead, setLastRead] = useState<LastRead | null>(null);
  const [bookmarks, setBookmarks] = useState<string[]>([]); // "surah:ayah"
  const [showBookmarksOnly, setShowBookmarksOnly] = useState(false);
  const [prefs, setPrefs] = useState<QuranPrefs>(DEFAULT_PREFS);
  const [playerState, setPlayerState] = useState<QuranPlayerState | null>(null);
  const listRef = useRef<FlatList<QuranAyah> | null>(null);

  useEffect(() => {
    Promise.all([
      readJSON<LastRead | null>(STORAGE_KEYS.QURAN_LAST_READ, null),
      readJSON<string[]>(STORAGE_KEYS.QURAN_BOOKMARKS, []),
      readJSON<Partial<QuranPrefs> | null>(STORAGE_KEYS.QURAN_PREFS, null),
    ]).then(([savedLast, savedBm, savedPrefs]) => {
      if (savedLast && typeof savedLast.surahNumber === 'number') setLastRead(savedLast);
      if (Array.isArray(savedBm)) setBookmarks(savedBm);
      if (savedPrefs) {
        setPrefs({
          script: savedPrefs.script === 'cyrillic' ? 'cyrillic' : 'latin',
          showTranslation:
            typeof savedPrefs.showTranslation === 'boolean'
              ? savedPrefs.showTranslation
              : true,
          fontScale:
            typeof savedPrefs.fontScale === 'number'
              ? Math.max(0.85, Math.min(1.4, savedPrefs.fontScale))
              : 1.0,
        });
      }
    });
  }, []);

  useEffect(() => {
    return quranPlayer.subscribe((state) => {
      setPlayerState(state);
    });
  }, []);

  const updatePrefs = (partial: Partial<QuranPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...partial };
      void writeJSON(STORAGE_KEYS.QURAN_PREFS, next);
      return next;
    });
  };

  const openSurah = useCallback(async (surah: SurahMeta, scrollToAyah?: number) => {
    setSelectedSurah(surah);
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
      setError("Surani yuklab bo'lmadi. Internet aloqasini tekshiring.");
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

  const handleShareAyah = useCallback(
    async (surah: SurahMeta, item: QuranAyah) => {
      const trans = prefs.script === 'latin' ? item.uzLatin : item.uzCyrillic;
      try {
        await Share.share({
          message: `${surah.uzName} surasi, ${item.numberInSurah}-oyat\n\n${item.arabic}\n\n${trans}\n\n(Mavqit · Shayx Muhammad Sodiq tarjimasi)`,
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

    return (
      <View
        style={[
          styles.playerDock,
          {
            bottom: Math.max(88, insets.bottom + 80),
            backgroundColor: isDark ? 'rgba(13, 14, 19, 0.97)' : 'rgba(255, 255, 255, 0.98)',
            borderColor: colors.gold,
          },
        ]}
      >
        <View style={styles.playerTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.playerTitle, { color: colors.text }]} numberOfLines={1}>
              {playerState.surahName} · {playerState.ayahNumberInSurah}-oyat
            </Text>
            <Text style={[styles.playerSub, { color: colors.textMuted }]}>
              Mishary Alafasy {playerState.buffering ? '· Yuklanmoqda...' : `· ${playerState.ayahNumberInSurah}/${playerState.totalAyahs}`}
            </Text>
          </View>

          {/* Speed selector pills (slow down easily!) */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              void Haptics.selectionAsync();
              quranPlayer.cycleSpeed();
            }}
            style={[
              styles.speedBadge,
              {
                backgroundColor: isSlowed ? colors.gold : colors.goldSoft,
                borderColor: colors.gold,
              },
            ]}
          >
            <Ionicons
              name="speedometer-outline"
              size={13}
              color={isSlowed ? '#050507' : colors.goldText}
            />
            <Text
              style={[
                styles.speedText,
                { color: isSlowed ? '#050507' : colors.goldText },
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

        <View style={styles.playerBottomRow}>
          {/* Quick speed chips */}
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
                      backgroundColor: active ? colors.goldSoft : 'transparent',
                      borderColor: active ? colors.gold : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.miniSpeedText,
                      { color: active ? colors.goldText : colors.textMuted },
                    ]}
                  >
                    {spd}x
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Transport controls */}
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
              style={[styles.playPauseCircle, { backgroundColor: colors.gold }]}
            >
              <Ionicons
                name={playerState.playing ? 'pause' : 'play'}
                size={18}
                color="#050507"
              />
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
      </View>
    );
  };

  if (selectedSurah) {
    const showBismillah = selectedSurah.number !== 1 && selectedSurah.number !== 9;
    return (
      <View style={[styles.root, { backgroundColor: colors.bg }]}>
        <View style={[styles.readerTop, { paddingTop: insets.top + 10, borderBottomColor: colors.border }]}>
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
                void quranPlayer.playAyah(selectedSurah.number, selectedSurah.uzName, ayahs, 0);
                saveLastRead(selectedSurah.number, 1);
              }}
              style={[styles.listenAllBtn, { backgroundColor: colors.gold }]}
            >
              <Ionicons name="play" size={14} color="#050507" />
              <Text style={styles.listenAllText}>Tinglash</Text>
            </TouchableOpacity>
          </View>

          {/* Compact Reader Controls */}
          <View style={styles.toolbarRow}>
            <TouchableOpacity
              onPress={() =>
                updatePrefs({ script: prefs.script === 'latin' ? 'cyrillic' : 'latin' })
              }
              style={[styles.toolChip, { backgroundColor: colors.surface, borderColor: colors.border }]}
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
                    fontScale: Math.min(1.4, Math.round((prefs.fontScale + 0.1) * 100) / 100),
                  })
                }
                style={[styles.toolChip, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <Text style={[styles.toolChipText, { color: colors.goldText }]}>A+</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {loading ? (
          <View style={styles.centerWrap}>
            <ActivityIndicator size="large" color={colors.gold} />
            <Text style={[styles.loadingText, { color: colors.textMuted }]}>
              {selectedSurah.uzName} surasi yuklanmoqda...
            </Text>
          </View>
        ) : error ? (
          <View style={styles.centerWrap}>
            <Ionicons name="cloud-offline-outline" size={40} color={colors.textMuted} />
            <Text style={[styles.errorText, { color: colors.textMuted }]}>{error}</Text>
            <TouchableOpacity
              onPress={() => void openSurah(selectedSurah)}
              style={[styles.retryBtn, { backgroundColor: colors.gold }]}
            >
              <Text style={styles.retryBtnText}>Qayta urinish</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={ayahs}
            keyExtractor={(item) => String(item.number)}
            onScrollToIndexFailed={() => {}}
            initialNumToRender={12}
            maxToRenderPerBatch={10}
            windowSize={7}
            removeClippedSubviews
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 12,
              paddingBottom: (isPlayerVisible ? 205 : 112) + insets.bottom,
            }}
            ListHeaderComponent={
              showBismillah ? (
                <View
                  style={[
                    styles.bismillahCard,
                    { backgroundColor: colors.goldSoft, borderColor: colors.border },
                  ]}
                >
                  <Text style={[styles.bismillahText, { color: colors.goldText }]}>
                    بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                  </Text>
                </View>
              ) : undefined
            }
            renderItem={({ item, index }) => {
              const isPlayingThis = Boolean(
                playerState?.active &&
                  playerState.surahNumber === selectedSurah.number &&
                  playerState.ayahIndex === index
              );
              const isBm = bookmarkSet.has(`${selectedSurah.number}:${item.numberInSurah}`);
              return (
                <AyahRowItem
                  item={item}
                  index={index}
                  isPlayingThis={isPlayingThis}
                  isAudioPlaying={Boolean(playerState?.playing)}
                  isBookmarked={isBm}
                  script={prefs.script}
                  showTranslation={prefs.showTranslation}
                  fontScale={prefs.fontScale}
                  surfaceColor={colors.surface}
                  borderColor={colors.border}
                  goldColor={colors.gold}
                  goldSoftColor={colors.goldSoft}
                  goldTextColor={colors.goldText}
                  textColor={colors.text}
                  textMutedColor={colors.textMuted}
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

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <View style={[styles.topArea, { paddingTop: insets.top + 14 }]}>
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Qur‘on</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              114 sura · Shayx Muhammad Sodiq tarjimasi
            </Text>
          </View>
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

        {/* Search Input */}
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
      </View>

      <FlatList
        data={filteredSurahs}
        keyExtractor={(item) => String(item.number)}
        initialNumToRender={12}
        maxToRenderPerBatch={10}
        windowSize={7}
        removeClippedSubviews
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
  lastReadArabic: { fontSize: 20, fontWeight: '600' },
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
  surahMeta: { fontSize: 11.5, marginTop: 1 },
  surahArabic: { fontSize: 21, fontWeight: '600' },
  readerTop: {
    paddingHorizontal: 14,
    paddingBottom: 10,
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
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    gap: 8,
  },
  toolChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  toolChipText: { fontSize: 12, fontWeight: '700' },
  fontPair: { flexDirection: 'row', gap: 6 },
  bismillahCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  bismillahText: { fontSize: 24, fontWeight: '600' },
  ayahCard: {
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
  },
  ayahTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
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
    textAlign: 'right',
    writingDirection: 'rtl',
    fontWeight: '600',
    marginBottom: 8,
  },
  ayahTranslation: {
    fontWeight: '400',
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
    borderRadius: 20,
    borderWidth: 1.3,
    paddingHorizontal: 13,
    paddingVertical: 10,
    elevation: 16,
    shadowColor: '#000000',
    shadowOpacity: 0.45,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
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
