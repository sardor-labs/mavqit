import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { DuasScreen } from './DuasScreen';
import { TasbihScreen } from './TasbihScreen';

export const ZikrScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const [subTab, setSubTab] = useState<'tasbih' | 'duas'>('tasbih');

  const activePillBg = isDark ? 'rgba(52, 211, 153, 0.18)' : 'rgba(6, 95, 70, 0.12)';
  const activePillBorder = isDark ? 'rgba(153, 246, 228, 0.45)' : 'rgba(6, 95, 70, 0.35)';
  const activeColor = isDark ? '#99F6E4' : '#065F46';

  const switchTab = (next: 'tasbih' | 'duas') => {
    if (next === subTab) return;
    void Haptics.selectionAsync();
    setSubTab(next);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <View style={[styles.switcherWrap, { paddingTop: insets.top + 10 }]}>
        <View
          style={[
            styles.segment,
            {
              backgroundColor: isDark ? 'rgba(10, 24, 28, 0.85)' : colors.surface,
              borderColor: isDark ? 'rgba(153, 246, 228, 0.18)' : colors.border,
            },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={() => switchTab('tasbih')}
            style={[
              styles.segBtn,
              subTab === 'tasbih' && {
                backgroundColor: activePillBg,
                borderColor: activePillBorder,
                borderWidth: 1,
              },
            ]}
          >
            <Ionicons
              name={subTab === 'tasbih' ? 'radio-button-on' : 'radio-button-off'}
              size={15}
              color={subTab === 'tasbih' ? activeColor : colors.textMuted}
            />
            <Text
              style={[
                styles.segText,
                { color: subTab === 'tasbih' ? activeColor : colors.textMuted },
              ]}
            >
              Tasbeh
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.82}
            onPress={() => switchTab('duas')}
            style={[
              styles.segBtn,
              subTab === 'duas' && {
                backgroundColor: activePillBg,
                borderColor: activePillBorder,
                borderWidth: 1,
              },
            ]}
          >
            <Ionicons
              name={subTab === 'duas' ? 'sparkles' : 'sparkles-outline'}
              size={15}
              color={subTab === 'duas' ? activeColor : colors.textMuted}
            />
            <Text
              style={[
                styles.segText,
                { color: subTab === 'duas' ? activeColor : colors.textMuted },
              ]}
            >
              Duolar
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.body}>
        {subTab === 'tasbih' ? (
          <TasbihScreen embedded />
        ) : (
          <DuasScreen embedded />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  switcherWrap: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  segment: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    padding: 4,
    gap: 6,
  },
  segBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 12,
  },
  segText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  body: {
    flex: 1,
  },
});
