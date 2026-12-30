import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CURATED_CITIES } from '../data/cities';
import { detectCurrentCity, searchCitiesWorldwide } from '../services/citySearch';
import { useTheme } from '../theme/ThemeContext';
import { City } from '../types';

interface CityPickerModalProps {
  visible: boolean;
  selectedCity: City;
  onSelect: (city: City) => void;
  onClose: () => void;
}

export const CityPickerModal: React.FC<CityPickerModalProps> = ({
  visible,
  selectedCity,
  onSelect,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? StatusBar.currentHeight ?? 36 : 0
  );
  const { colors, isDark } = useTheme();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<City[]>(CURATED_CITIES);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {
      setQuery('');
      setGpsError(null);
      setResults(CURATED_CITIES);
      return;
    }
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    const handle = setTimeout(async () => {
      setSearching(true);
      const list = await searchCitiesWorldwide(query);
      if (active) {
        setResults(list);
        setSearching(false);
      }
    }, 280);
    return () => {
      active = false;
      clearTimeout(handle);
    };
  }, [query, visible]);

  const handleDetectGps = async () => {
    setLocating(true);
    setGpsError(null);
    const res = await detectCurrentCity();
    setLocating(false);
    if (res.city) {
      onSelect(res.city);
      onClose();
    } else {
      setGpsError(res.error || "Joylashuvni aniqlab bo‘lmadi.");
    }
  };

  const quickUzCities = CURATED_CITIES.filter((c) => c.isUzbekistan).slice(0, 6);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View
        style={[
          styles.root,
          {
            backgroundColor: colors.bg,
            paddingTop: topInset + 8,
            paddingBottom: Math.max(insets.bottom, 16),
          },
        ]}
      >
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Text style={[styles.title, { color: colors.text }]}>Shahar tanlash</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.body}>
          {/* Search Input */}
          <View
            style={[
              styles.searchBox,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons name="search" size={18} color={colors.textMuted} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder="Istalgan shaharni qidiring (masalan: Toshkent, London)"
              placeholderTextColor={colors.textMuted}
              value={query}
              onChangeText={setQuery}
              autoCorrect={false}
              returnKeyType="search"
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={18} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          {/* GPS Detect Button */}
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={handleDetectGps}
            disabled={locating}
            style={[styles.gpsBtn, { backgroundColor: colors.primary }]}
          >
            {locating ? (
              <ActivityIndicator size="small" color={colors.primaryText} />
            ) : (
              <Ionicons name="locate" size={19} color={colors.primaryText} />
            )}
            <Text style={[styles.gpsBtnText, { color: colors.primaryText }]}>
              {locating ? 'Joylashuv aniqlanmoqda...' : 'GPS orqali avtomatik aniqlash'}
            </Text>
          </TouchableOpacity>

          {gpsError && (
            <Text style={[styles.gpsError, { color: colors.danger }]}>{gpsError}</Text>
          )}

          {/* Quick Uzbek city pills */}
          {!query.trim() && (
            <View style={styles.quickSection}>
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                O‘zbekiston shaharlari
              </Text>
              <View style={styles.pillRow}>
                {quickUzCities.map((c) => {
                  const isSel = c.id === selectedCity.id;
                  return (
                    <TouchableOpacity
                      key={c.id}
                      onPress={() => {
                        onSelect(c);
                        onClose();
                      }}
                      style={[
                        styles.pill,
                        {
                          backgroundColor: isSel ? colors.primary : colors.surface,
                          borderColor: isSel ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.pillText,
                          { color: isSel ? colors.primaryText : colors.text },
                        ]}
                      >
                        {c.uzName}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          <View style={styles.listHeaderRow}>
            <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
              {query.trim() ? 'Qidiruv natijalari' : 'Barcha mashhur shaharlar (dunyo bo‘ylab)'}
            </Text>
            {searching && <ActivityIndicator size="small" color={colors.primary} />}
          </View>

          <FlatList
            data={results}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              !searching ? (
                <View style={styles.emptyWrap}>
                  <Ionicons name="globe-outline" size={38} color={colors.textMuted} />
                  <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                    Shahar topilmadi. Boshqacha yozib ko‘ring.
                  </Text>
                </View>
              ) : undefined
            }
            renderItem={({ item }) => {
              const active =
                item.id === selectedCity.id ||
                (Math.abs(item.latitude - selectedCity.latitude) < 0.05 &&
                  Math.abs(item.longitude - selectedCity.longitude) < 0.05);
              return (
                <TouchableOpacity
                  activeOpacity={0.72}
                  onPress={() => {
                    onSelect(item);
                    onClose();
                  }}
                  style={[
                    styles.cityRow,
                    {
                      backgroundColor: active
                        ? colors.goldSoft
                        : colors.surface,
                      borderColor: active ? colors.gold : colors.border,
                    },
                  ]}
                >
                  <View style={styles.cityInfo}>
                    <Text style={[styles.cityName, { color: colors.text }]}>{item.uzName}</Text>
                    <Text style={[styles.cityMeta, { color: colors.textMuted }]}>
                      {[item.admin1, item.country].filter(Boolean).join(', ')}
                    </Text>
                  </View>
                  {active ? (
                    <Ionicons name="checkmark-circle" size={22} color={colors.primaryLight} />
                  ) : (
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                  )}
                </TouchableOpacity>
              );
            }}
          />
        </View>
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
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  title: { fontSize: 18, fontWeight: '700' },
  closeBtn: { padding: 4 },
  body: { flex: 1, paddingHorizontal: 16, paddingTop: 14 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 14.5,
  },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
    paddingVertical: 12,
    marginTop: 10,
  },
  gpsBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  gpsError: {
    fontSize: 12.5,
    marginTop: 6,
    textAlign: 'center',
  },
  quickSection: {
    marginTop: 16,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 99,
    borderWidth: 1,
  },
  pillText: {
    fontSize: 13,
    fontWeight: '600',
  },
  listHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    marginBottom: 4,
  },
  listContent: {
    paddingBottom: 28,
  },
  cityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
  },
  cityInfo: { flex: 1, paddingRight: 10 },
  cityName: { fontSize: 15.5, fontWeight: '600' },
  cityMeta: { fontSize: 12.5, marginTop: 2 },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 10,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
});
