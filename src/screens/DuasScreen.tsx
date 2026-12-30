import React, { useEffect, useMemo, useState } from 'react';
import {
  BackHandler,
  FlatList,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { DUAS } from '../data/duas';
import { readJSON, STORAGE_KEYS, writeJSON } from '../services/storage';
import { useTheme } from '../theme/ThemeContext';
import { DuaCategory, DuaItem } from '../types';

interface BentoTile {
  key: DuaCategory;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  mciIcon?: keyof typeof MaterialCommunityIcons.glyphMap;
}

const BENTO_TILES: BentoTile[] = [
  { key: 'tonggi', title: 'Tonggi', subtitle: 'Tonggi zikrlar', icon: 'sunny' },
  { key: 'kechki', title: 'Kechki', subtitle: 'Kechki zikrlar', icon: 'moon' },
  { key: 'namoz', title: 'Namoz', subtitle: 'Namozdan keyin', icon: 'book-outline', mciIcon: 'mosque-outline' },
  { key: 'uyqu', title: 'Uyqu', subtitle: 'Uxlashdan oldin', icon: 'bed-outline' },
];

const SPOTLIGHT_DUA_ID = 'namoz-2'; // Oyatul Kursiy

export const DuasScreen: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();

  const [selectedCat, setSelectedCat] = useState<DuaCategory | 'kundalik' | 'favorites' | null>(
    null
  );
  const [spotlightOnlyId, setSpotlightOnlyId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, number>>({});
  const [fontScale, setFontScale] = useState(1.0);

  const { todayKey } = useApp();

  useEffect(() => {
    readJSON<string[]>(STORAGE_KEYS.DUA_FAVORITES, []).then((saved) => {
      if (Array.isArray(saved)) setFavorites(saved);
    });
    readJSON<number | null>(STORAGE_KEYS.DUA_FONT_SCALE, null).then((saved) => {
      if (typeof saved === 'number' && saved >= 0.85 && saved <= 1.35) {
        setFontScale(saved);
      }
    });
  }, []);

  useEffect(() => {
    let active = true;
    readJSON<Record<string, number>>(STORAGE_KEYS.DUA_PROGRESS_PREFIX + todayKey, {}).then(
      (saved) => {
        if (!active) return;
        setProgressMap(saved && typeof saved === 'object' ? saved : {});
      }
    );
    return () => {
      active = false;
    };
  }, [todayKey]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (spotlightOnlyId !== null || selectedCat !== null || query.trim().length > 0) {
        setSpotlightOnlyId(null);
        setSelectedCat(null);
        setQuery('');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [spotlightOnlyId, selectedCat, query]);

  const changeFontScale = (delta: number) => {
    setFontScale((prev) => {
      const next = Math.max(0.85, Math.min(1.35, Math.round((prev + delta) * 100) / 100));
      void writeJSON(STORAGE_KEYS.DUA_FONT_SCALE, next);
      return next;
    });
  };

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      void writeJSON(STORAGE_KEYS.DUA_FAVORITES, next);
      return next;
    });
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleTapRepeat = (id: string, target: number) => {
    setProgressMap((prev) => {
      const cur = prev[id] || 0;
      const next = cur >= target ? 0 : cur + 1;
      if (next >= target) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      const updated = { ...prev, [id]: next };
      void writeJSON(STORAGE_KEYS.DUA_PROGRESS_PREFIX + todayKey, updated);
      return updated;
    });
  };

  const handleShareDua = async (item: DuaItem) => {
    try {
      await Share.share({
        message: `${item.title}\n\n${item.arabic}\n\nO‘qilishi:\n${item.transliteration}\n\nMa’nosi:\n${item.meaning}\n\n— ${item.source} (Mavqit)`,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  const showBentoHome = !selectedCat && !spotlightOnlyId && !query.trim();

  const filteredDuas = useMemo<DuaItem[]>(() => {
    if (spotlightOnlyId) {
      return DUAS.filter((d) => d.id === spotlightOnlyId);
    }
    const q = query.trim().toLowerCase();
    return DUAS.filter((d) => {
      if (selectedCat === 'favorites' && !favorites.includes(d.id)) return false;
      if (selectedCat && selectedCat !== 'favorites' && d.category !== selectedCat) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.transliteration.toLowerCase().includes(q) ||
        d.meaning.toLowerCase().includes(q)
      );
    });
  }, [selectedCat, spotlightOnlyId, query, favorites]);

  const countByCat = (cat: DuaCategory) => DUAS.filter((d) => d.category === cat).length;

  const doneCats = useMemo(() => {
    const map: Record<DuaCategory, boolean> = {
      tonggi: false,
      kechki: false,
      namoz: false,
      uyqu: false,
      kundalik: false,
    };
    for (const d of DUAS) {
      if ((progressMap[d.id] ?? 0) >= d.repeatCount) {
        map[d.category] = true;
      }
    }
    return map;
  }, [progressMap]);

  const completedMainCats = BENTO_TILES.filter((t) => doneCats[t.key]).length;
  const glassBorder = isDark ? 'rgba(153, 246, 228, 0.22)' : 'rgba(6, 95, 70, 0.16)';
  const glassSurface = isDark ? 'rgba(14, 30, 34, 0.65)' : 'rgba(255, 255, 255, 0.85)';
  const accentText = isDark ? '#99F6E4' : '#065F46';
  const activeBg = isDark ? 'rgba(52, 211, 153, 0.18)' : 'rgba(6, 95, 70, 0.12)';

  const activeHeading = useMemo(() => {
    if (spotlightOnlyId) return 'Kun duosi';
    if (selectedCat === 'favorites') return 'Sevimlilar';
    if (selectedCat === 'kundalik') return 'Kundalik';
    const tile = BENTO_TILES.find((t) => t.key === selectedCat);
    return tile ? tile.title : 'Qidiruv natijalari';
  }, [selectedCat, spotlightOnlyId]);

  const resetToBento = () => {
    setSelectedCat(null);
    setSpotlightOnlyId(null);
    setQuery('');
  };

  return (
    <LinearGradient
      colors={
        isDark
          ? ['#072427', '#041216', '#050507']
          : ['#ECF7F4', '#F6FAF8', '#FCF9F2']
      }
      locations={[0, 0.45, 1]}
      style={styles.root}
    >
      <View style={[styles.topArea, { paddingTop: embedded ? 2 : insets.top + 14 }, embedded && { paddingBottom: 6 }]}>
        {!embedded ? (
          <>
            <View style={styles.headerRow}>
              <Text style={[styles.title, { color: colors.text }]}>Duolar</Text>
              <View style={styles.fontControls}>
                <TouchableOpacity
                  onPress={() => changeFontScale(-0.1)}
                  style={[
                    styles.fontBtn,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Text style={[styles.fontBtnText, { color: colors.goldText }]}>A-</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => changeFontScale(0.1)}
                  style={[
                    styles.fontBtn,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Text style={[styles.fontBtnText, { color: colors.goldText }]}>A+</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Sleek Search Bar */}
            <View
              style={[
                styles.searchWrap,
                { backgroundColor: glassSurface, borderColor: glassBorder },
              ]}
            >
              <Ionicons name="search" size={17} color={colors.textMuted} />
              <TextInput
                value={query}
                onChangeText={(txt) => {
                  setQuery(txt);
                  if (txt.trim()) {
                    setSpotlightOnlyId(null);
                  }
                }}
                placeholder="Qidirish..."
                placeholderTextColor={colors.textMuted}
                style={[styles.searchInput, { color: colors.text }]}
              />
              {query.length > 0 && (
                <TouchableOpacity onPress={() => setQuery('')}>
                  <Ionicons name="close-circle" size={17} color={colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>
          </>
        ) : (
          <View style={styles.embeddedSearchRow}>
            <View
              style={[
                styles.searchWrap,
                styles.searchWrapEmbedded,
                { backgroundColor: glassSurface, borderColor: glassBorder },
              ]}
            >
              <Ionicons name="search" size={16} color={colors.textMuted} />
              <TextInput
                value={query}
                onChangeText={(txt) => {
                  setQuery(txt);
                  if (txt.trim()) {
                    setSpotlightOnlyId(null);
                  }
                }}
                placeholder="Qidirish..."
                placeholderTextColor={colors.textMuted}
                style={[styles.searchInput, { color: colors.text }]}
              />
              {query.length > 0 && (
                <TouchableOpacity onPress={() => setQuery('')}>
                  <Ionicons name="close-circle" size={16} color={colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>
            <View style={styles.fontControls}>
              <TouchableOpacity
                onPress={() => changeFontScale(-0.1)}
                style={[
                  styles.fontBtn,
                  styles.fontBtnEmbedded,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.fontBtnText, { color: colors.goldText }]}>A-</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => changeFontScale(0.1)}
                style={[
                  styles.fontBtn,
                  styles.fontBtnEmbedded,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.fontBtnText, { color: colors.goldText }]}>A+</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {showBentoHome ? (
        /* D-B · Bento Bo'limlar Home */
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.bentoScroll,
            { paddingBottom: 24 },
          ]}
        >
          {/* Bugungi zikrlar live progress card */}
          <View
            style={[
              styles.todayZikrCard,
              { backgroundColor: glassSurface, borderColor: glassBorder },
            ]}
          >
            <View style={styles.todayZikrTop}>
              <Text style={[styles.todayZikrTitle, { color: accentText }]}>
                Bugungi zikrlar
              </Text>
              <Text style={[styles.todayZikrCount, { color: colors.goldText }]}>
                {completedMainCats} / 4
              </Text>
            </View>
            <View
              style={[
                styles.todayProgressTrack,
                { backgroundColor: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(6,95,70,0.10)' },
              ]}
            >
              <LinearGradient
                colors={['#34D399', '#E5B94C']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[
                  styles.todayProgressFill,
                  { width: `${Math.max(4, (completedMainCats / 4) * 100)}%` },
                ]}
              />
            </View>
            <View style={styles.todayMiniRow}>
              {BENTO_TILES.map((t) => {
                const isDone = doneCats[t.key];
                return (
                  <TouchableOpacity
                    key={t.key}
                    activeOpacity={0.78}
                    onPress={() => setSelectedCat(t.key)}
                    style={[
                      styles.todayMiniChip,
                      {
                        backgroundColor: isDone
                          ? activeBg
                          : isDark
                          ? 'rgba(255,255,255,0.04)'
                          : 'rgba(255,255,255,0.7)',
                        borderColor: isDone ? accentText : glassBorder,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.todayMiniText,
                        { color: isDone ? accentText : colors.textMuted },
                      ]}
                      numberOfLines={1}
                    >
                      {t.title} {isDone ? '✓' : ''}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* 2x2 Main Bento Grid */}
          <View style={[styles.bentoGrid, embedded && { gap: 9 }]}>
            {BENTO_TILES.map((tile) => {
              const isDone = doneCats[tile.key];
              return (
                <TouchableOpacity
                  key={tile.key}
                  activeOpacity={0.8}
                  onPress={() => setSelectedCat(tile.key)}
                  style={[
                    styles.bentoTile,
                    embedded && styles.bentoTileEmbedded,
                    {
                      backgroundColor: glassSurface,
                      borderColor: isDone ? 'rgba(52, 211, 153, 0.45)' : glassBorder,
                    },
                  ]}
                >
                  <View style={styles.bentoTopRow}>
                    <View
                      style={[
                        styles.bentoIconWrap,
                        embedded && styles.bentoIconWrapEmbedded,
                        { backgroundColor: colors.goldSoft },
                      ]}
                    >
                      {tile.mciIcon ? (
                        <MaterialCommunityIcons
                          name={tile.mciIcon}
                          size={embedded ? 19 : 22}
                          color={colors.gold}
                        />
                      ) : (
                        <Ionicons name={tile.icon} size={embedded ? 19 : 22} color={colors.gold} />
                      )}
                    </View>
                    {isDone && (
                      <Ionicons name="checkmark-circle" size={16} color="#34D399" />
                    )}
                  </View>
                  <Text style={[styles.bentoTitle, embedded && { fontSize: 15.5 }, { color: colors.text }]}>
                    {tile.title}
                  </Text>
                  <Text style={[styles.bentoSub, { color: colors.textMuted }]}>
                    {tile.subtitle} · {countByCat(tile.key)} ta
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Secondary Row: Kundalik & Sevimlilar */}
          <View style={[styles.secondaryRow, embedded && { gap: 9, marginTop: 9 }]}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setSelectedCat('kundalik')}
              style={[
                styles.secondaryTile,
                embedded && { paddingVertical: 10 },
                { backgroundColor: glassSurface, borderColor: glassBorder },
              ]}
            >
              <Ionicons name="leaf-outline" size={18} color={colors.gold} />
              <Text style={[styles.secondaryTitle, { color: colors.text }]}>
                Kundalik ({countByCat('kundalik')})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setSelectedCat('favorites')}
              style={[
                styles.secondaryTile,
                embedded && { paddingVertical: 10 },
                { backgroundColor: glassSurface, borderColor: glassBorder },
              ]}
            >
              <Ionicons
                name={favorites.length > 0 ? 'heart' : 'heart-outline'}
                size={18}
                color={favorites.length > 0 ? '#F87171' : colors.gold}
              />
              <Text style={[styles.secondaryTitle, { color: colors.text }]}>
                Sevimlilar ({favorites.length})
              </Text>
            </TouchableOpacity>
          </View>

          {/* Highlighted Spotlight Card: Kun duosi: Oyatul Kursiy */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setSpotlightOnlyId(SPOTLIGHT_DUA_ID)}
            style={[
              styles.spotlightCard,
              embedded && { padding: 13, marginTop: 9 },
              {
                backgroundColor: isDark ? 'rgba(229,185,76,0.12)' : colors.goldSoft,
                borderColor: colors.gold,
              },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.spotLabel, { color: colors.goldText }]}>
                Kun duosi
              </Text>
              <Text style={[styles.spotTitle, embedded && { fontSize: 16.5 }, { color: colors.text }]}>
                Oyatul Kursiy
              </Text>
              <Text style={[styles.spotSub, { color: colors.textMuted }]}>
                Baqara surasi, 255-oyat · O‘qish uchun bosing
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={22} color={colors.gold} />
          </TouchableOpacity>

          {/* Quick preview of top dua card */}
          <View
            style={[
              styles.previewBox,
              embedded && { padding: 12, marginTop: 9 },
              { backgroundColor: glassSurface, borderColor: glassBorder },
            ]}
          >
            <Text style={[styles.previewArabic, embedded && { fontSize: 18, lineHeight: 30 }, { color: colors.goldText }]}>
              رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً
            </Text>
            <Text style={[styles.previewMeaning, { color: colors.textMuted }]}>
              «Parvardigorimiz, bizga bu dunyoda ham, oxiratda ham yaxshilik ber...»
            </Text>
          </View>
        </ScrollView>
      ) : (
        /* Detail Reading List View */
        <View style={{ flex: 1 }}>
          <View style={styles.backBar}>
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={resetToBento}
              style={[
                styles.backPill,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Ionicons name="chevron-back" size={16} color={colors.gold} />
              <Text style={[styles.backText, { color: colors.goldText }]}>Bo‘limlar</Text>
            </TouchableOpacity>
            <Text style={[styles.activeHeading, { color: colors.text }]}>
              {activeHeading}
            </Text>
          </View>

          <FlatList
            data={filteredDuas}
            keyExtractor={(item) => item.id}
            contentContainerStyle={[
              styles.listContent,
              { paddingBottom: 24 },
            ]}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <Ionicons name="book-outline" size={38} color={colors.textMuted} />
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                  {selectedCat === 'favorites'
                    ? 'Hali sevimli duolar qo‘shilmagan.'
                    : 'Mos keluvchi duo topilmadi.'}
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const isFav = favorites.includes(item.id);
              const curCount = progressMap[item.id] || 0;
              const isDone = curCount >= item.repeatCount;

              return (
                <View
                  style={[
                    styles.card,
                    {
                      backgroundColor: colors.surface,
                      borderColor: isDone ? '#34D399' : colors.border,
                      borderWidth: isDone ? 1.4 : 1,
                    },
                  ]}
                >
                  <View style={styles.cardHeader}>
                    <Text style={[styles.cardTitle, { color: colors.text }]}>
                      {item.title}
                    </Text>
                    <View style={styles.cardHeaderActions}>
                      <TouchableOpacity
                        onPress={() => void handleShareDua(item)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Ionicons name="share-outline" size={20} color={colors.gold} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => toggleFavorite(item.id)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Ionicons
                          name={isFav ? 'heart' : 'heart-outline'}
                          size={21}
                          color={isFav ? '#F87171' : colors.textMuted}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.arabicBox,
                      {
                        backgroundColor: isDark
                          ? 'rgba(229, 185, 76, 0.06)'
                          : colors.surfaceAlt,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.arabicText,
                        {
                          color: colors.goldText,
                          fontSize: Math.round(22 * fontScale),
                          lineHeight: Math.round(42 * fontScale),
                        },
                      ]}
                    >
                      {item.arabic}
                    </Text>
                  </View>

                  <Text style={[styles.label, { color: colors.gold }]}>O‘qilishi:</Text>
                  <Text
                    style={[
                      styles.translit,
                      {
                        color: colors.text,
                        fontSize: Math.round(13.5 * fontScale),
                        lineHeight: Math.round(20 * fontScale),
                      },
                    ]}
                  >
                    {item.transliteration}
                  </Text>

                  <Text style={[styles.label, { color: colors.textMuted }]}>Ma‘nosi:</Text>
                  <Text
                    style={[
                      styles.meaning,
                      {
                        color: colors.textMuted,
                        fontSize: Math.round(13.5 * fontScale),
                        lineHeight: Math.round(20 * fontScale),
                      },
                    ]}
                  >
                    {item.meaning}
                  </Text>

                  <View style={[styles.cardFooter, { borderTopColor: colors.border }]}>
                    <Text style={[styles.source, { color: colors.textMuted }]} numberOfLines={1}>
                      {item.source}
                    </Text>
                    <TouchableOpacity
                      activeOpacity={0.78}
                      onPress={() => handleTapRepeat(item.id, item.repeatCount)}
                      style={[
                        styles.repeatBtn,
                        {
                          backgroundColor: isDone ? '#34D399' : colors.goldSoft,
                          borderColor: isDone ? '#34D399' : colors.gold,
                        },
                      ]}
                    >
                      <Ionicons
                        name={isDone ? 'checkmark-circle' : 'repeat'}
                        size={15}
                        color={isDone ? '#050507' : colors.goldText}
                      />
                      <Text
                        style={[
                          styles.repeatText,
                          { color: isDone ? '#050507' : colors.goldText },
                        ]}
                      >
                        {isDone ? 'Bajarildi' : `${curCount} / ${item.repeatCount}`}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            }}
          />
        </View>
      )}
    </LinearGradient>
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
  title: {
    fontSize: 22,
    fontWeight: '800',
  },
  fontControls: {
    flexDirection: 'row',
    gap: 6,
  },
  fontBtn: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  fontBtnEmbedded: {
    paddingHorizontal: 9,
    paddingVertical: 9,
    borderRadius: 11,
  },
  fontBtnText: {
    fontSize: 12,
    fontWeight: '800',
  },
  embeddedSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchWrapEmbedded: {
    flex: 1,
    height: 40,
    borderRadius: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  bentoScroll: {
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  bentoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  bentoTile: {
    width: '48%',
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
  },
  bentoTileEmbedded: {
    borderRadius: 17,
    padding: 12,
  },
  bentoIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  bentoIconWrapEmbedded: {
    width: 36,
    height: 36,
    borderRadius: 11,
    marginBottom: 8,
  },
  bentoTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  bentoSub: {
    fontSize: 12,
    marginTop: 3,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  secondaryTile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 13,
  },
  secondaryTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  spotlightCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1.4,
    padding: 16,
    marginTop: 14,
    gap: 10,
  },
  spotLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  spotTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 2,
  },
  spotSub: {
    fontSize: 12,
    marginTop: 2,
  },
  previewBox: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginTop: 14,
  },
  previewArabic: {
    fontFamily: 'UthmanicHafs',
    fontWeight: 'normal',
    fontSize: 22,
    lineHeight: 40,
    textAlign: 'center',
    writingDirection: 'rtl',
    includeFontPadding: true,
  },
  previewMeaning: {
    fontSize: 12.5,
    textAlign: 'center',
    marginTop: 6,
    fontStyle: 'italic',
  },
  backBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  backPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1,
  },
  backText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  activeHeading: {
    fontSize: 16,
    fontWeight: '800',
  },
  listContent: {
    paddingHorizontal: 16,
  },
  card: {
    borderRadius: 18,
    padding: 15,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  cardTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
  },
  cardHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  arabicBox: {
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  arabicText: {
    fontFamily: 'UthmanicHafs',
    fontWeight: 'normal',
    textAlign: 'right',
    writingDirection: 'rtl',
    includeFontPadding: true,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 4,
    marginBottom: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  translit: {
    fontWeight: '500',
    marginBottom: 6,
  },
  meaning: {},
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  source: {
    flex: 1,
    fontSize: 11.5,
    fontStyle: 'italic',
  },
  repeatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1,
  },
  repeatText: {
    fontSize: 12.5,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 10,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  todayZikrCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 12,
    marginBottom: 10,
  },
  todayZikrTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 7,
  },
  todayZikrTitle: {
    fontSize: 12,
    fontWeight: '800',
  },
  todayZikrCount: {
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  todayProgressTrack: {
    width: '100%',
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 9,
  },
  todayProgressFill: {
    height: '100%',
    borderRadius: 3,
  },
  todayMiniRow: {
    flexDirection: 'row',
    gap: 6,
  },
  todayMiniChip: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 5,
    alignItems: 'center',
  },
  todayMiniText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  bentoTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
});
