import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { IslamicPatternHeader } from '../components/IslamicPatternHeader';
import { useApp } from '../context/AppContext';
import { DUA_CATEGORIES, DUAS } from '../data/duas';
import { readJSON, STORAGE_KEYS, writeJSON } from '../services/storage';
import { getActiveSkyState } from '../theme/skyThemes';
import { useTheme } from '../theme/ThemeContext';
import { DuaCategory } from '../types';

export const DuasScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();

  const { todayTimes } = useApp();
  const skyTheme = getActiveSkyState(todayTimes).theme;

  const [category, setCategory] = useState<DuaCategory | 'all' | 'favorites'>('all');
  const [query, setQuery] = useState('');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, number>>({});
  const [fontScale, setFontScale] = useState(1.0);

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

  const changeFontScale = (delta: number) => {
    setFontScale((prev) => {
      const next = Math.max(0.85, Math.min(1.35, Math.round((prev + delta) * 100) / 100));
      void writeJSON(STORAGE_KEYS.DUA_FONT_SCALE, next);
      return next;
    });
  };

  const completedDuasCount = useMemo(
    () => DUAS.filter((d) => (progressMap[d.id] || 0) >= d.repeatCount).length,
    [progressMap]
  );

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
      return { ...prev, [id]: next };
    });
  };

  const filteredDuas = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DUAS.filter((d) => {
      if (category === 'favorites' && !favorites.includes(d.id)) return false;
      if (category !== 'all' && category !== 'favorites' && d.category !== category) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.transliteration.toLowerCase().includes(q) ||
        d.meaning.toLowerCase().includes(q)
      );
    });
  }, [category, query, favorites]);

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <IslamicPatternHeader
        gradientColors={skyTheme.headerGradient}
        style={{
          paddingTop: insets.top + 12,
          paddingHorizontal: 18,
          paddingBottom: 16,
          borderBottomLeftRadius: 28,
          borderBottomRightRadius: 28,
        }}
      >
        <View style={styles.headerTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Duolar va Zikrlar</Text>
            <Text style={styles.headerSub}>
              {completedDuasCount > 0
                ? `${completedDuasCount} / ${DUAS.length} bajarildi`
                : 'Arabcha matn, o‘qilishi va ma‘nosi'}
            </Text>
          </View>
          <View style={styles.fontControls}>
            <TouchableOpacity
              onPress={() => changeFontScale(-0.1)}
              style={styles.fontBtn}
            >
              <Text style={styles.fontBtnText}>A-</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => changeFontScale(0.1)}
              style={styles.fontBtn}
            >
              <Text style={styles.fontBtnText}>A+</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Search Input */}
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={17} color="rgba(255,255,255,0.75)" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Duo qidirish..."
            placeholderTextColor="rgba(255,255,255,0.65)"
            style={styles.searchInput}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={17} color="rgba(255,255,255,0.75)" />
            </TouchableOpacity>
          )}
        </View>
      </IslamicPatternHeader>

      {/* Category Chips */}
      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          {DUA_CATEGORIES.map((cat) => {
            const active = category === cat.key;
            return (
              <TouchableOpacity
                key={cat.key}
                onPress={() => setCategory(cat.key)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.gold : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? '#FFFFFF' : colors.text },
                  ]}
                >
                  {cat.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Dua List */}
      <FlatList
        data={filteredDuas}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.listContent, { paddingBottom: 112 + insets.bottom }]}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Ionicons name="book-outline" size={40} color={colors.textMuted} />
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              {category === 'favorites'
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
                  borderColor: isDone ? '#10B981' : colors.border,
                  borderWidth: isDone ? 1.5 : 1,
                },
              ]}
            >
              <View style={styles.cardHeader}>
                <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={2}>
                  {item.title}
                </Text>
                <TouchableOpacity onPress={() => toggleFavorite(item.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Ionicons
                    name={isFav ? 'heart' : 'heart-outline'}
                    size={22}
                    color={isFav ? '#EF4444' : colors.textMuted}
                  />
                </TouchableOpacity>
              </View>

              {/* Arabic Text */}
              <View
                style={[
                  styles.arabicBox,
                  { backgroundColor: isDark ? '#0A2C24' : '#F3F8F5' },
                ]}
              >
                <Text
                  style={[
                    styles.arabicText,
                    {
                      color: colors.primary,
                      fontSize: Math.round(22 * fontScale),
                      lineHeight: Math.round(38 * fontScale),
                    },
                  ]}
                >
                  {item.arabic}
                </Text>
              </View>

              {/* Uzbek Transliteration */}
              <Text style={[styles.label, { color: colors.goldText }]}>O‘qilishi:</Text>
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

              {/* Uzbek Meaning */}
              <Text style={[styles.label, { color: colors.primaryLight }]}>Ma‘nosi:</Text>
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

              {/* Footer: Source + Interactive Repeat Counter */}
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
                      backgroundColor: isDone ? '#10B981' : colors.surfaceAlt,
                      borderColor: isDone ? '#10B981' : colors.border,
                    },
                  ]}
                >
                  <Ionicons
                    name={isDone ? 'checkmark-circle' : 'repeat'}
                    size={15}
                    color={isDone ? '#FFFFFF' : colors.primary}
                  />
                  <Text
                    style={[
                      styles.repeatText,
                      { color: isDone ? '#FFFFFF' : colors.primary },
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
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  fontControls: {
    flexDirection: 'row',
    gap: 6,
  },
  fontBtn: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  fontBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  headerSub: {
    color: 'rgba(236,253,245,0.82)',
    fontSize: 13,
    marginTop: 2,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
    marginTop: 12,
  },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
  },
  chipsScroll: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 99,
    borderWidth: 1,
    marginRight: 8,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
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
  arabicBox: {
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  arabicText: {
    fontSize: 22,
    lineHeight: 38,
    textAlign: 'right',
    writingDirection: 'rtl',
    fontWeight: '600',
  },
  label: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 4,
    marginBottom: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  translit: {
    fontSize: 13.5,
    lineHeight: 20,
    fontWeight: '500',
    marginBottom: 6,
  },
  meaning: {
    fontSize: 13.5,
    lineHeight: 20,
  },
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
    fontSize: 12,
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
    fontWeight: '700',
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
});
