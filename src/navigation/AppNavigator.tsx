import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { DefaultTheme, DarkTheme, NavigationContainer } from '@react-navigation/native';
import {
  BottomTabBarProps,
  createBottomTabNavigator,
} from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { CityPickerModal } from '../components/CityPickerModal';
import { OnboardingPermissionModal } from '../components/OnboardingPermissionModal';
import { SettingsModal } from '../components/SettingsModal';
import { useApp } from '../context/AppContext';
import { CalendarScreen } from '../screens/CalendarScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { QiblaScreen } from '../screens/QiblaScreen';
import { QuranScreen } from '../screens/QuranScreen';
import { ZikrScreen } from '../screens/ZikrScreen';
import { useTheme } from '../theme/ThemeContext';

const Tab = createBottomTabNavigator();

function getTabIcon(
  routeName: string,
  focused: boolean
): keyof typeof Ionicons.glyphMap {
  switch (routeName) {
    case 'Namoz':
      return focused ? 'time' : 'time-outline';
    case "Qur'on":
      return focused ? 'book' : 'book-outline';
    case 'Qibla':
      return focused ? 'compass' : 'compass-outline';
    case 'Taqvim':
      return focused ? 'calendar' : 'calendar-outline';
    case 'Zikr':
      return focused ? 'sparkles' : 'sparkles-outline';
    default:
      return 'ellipse-outline';
  }
}

const FloatingTabBar: React.FC<BottomTabBarProps> = ({
  state,
  navigation,
}) => {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  const scrimHeight = Math.max(12, insets.bottom + 6) + 54;

  return (
    <>
      <LinearGradient
        pointerEvents="none"
        colors={
          isDark
            ? ['rgba(5, 5, 7, 0)', 'rgba(5, 5, 7, 0.94)']
            : ['rgba(247, 245, 240, 0)', 'rgba(247, 245, 240, 0.94)']
        }
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: scrimHeight,
        }}
      />
      <View
        pointerEvents="box-none"
        style={[
          styles.floatingOuter,
          {
            bottom: Math.max(12, insets.bottom + 6),
          },
        ]}
      >
      <LinearGradient
        colors={
          isDark
            ? ['rgba(18, 40, 44, 0.86)', 'rgba(8, 17, 20, 0.78)']
            : ['rgba(255, 255, 255, 0.88)', 'rgba(238, 247, 244, 0.80)']
        }
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={[
          styles.floatingPill,
          {
            borderColor: isDark
              ? 'rgba(153, 246, 228, 0.24)'
              : 'rgba(255, 255, 255, 0.92)',
            shadowColor: isDark ? '#020B0D' : '#0F172A',
          },
        ]}
      >
        {/* Top specular glass highlight hairline */}
        <View
          pointerEvents="none"
          style={[
            styles.glassHighlight,
            {
              backgroundColor: isDark
                ? 'rgba(255, 255, 255, 0.18)'
                : 'rgba(255, 255, 255, 0.92)',
            },
          ]}
        />
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              void Haptics.selectionAsync();
              navigation.navigate(route.name);
            }
          };

          const activeColor = isDark ? '#99F6E4' : '#065F46';
          const inactiveColor = isDark ? 'rgba(255, 255, 255, 0.62)' : colors.textMuted;

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              activeOpacity={0.8}
              onPress={onPress}
              style={[
                styles.tabItem,
                isFocused && [
                  styles.tabItemActive,
                  {
                    backgroundColor: isDark
                      ? 'rgba(52, 211, 153, 0.18)'
                      : 'rgba(6, 95, 70, 0.12)',
                    borderColor: isDark
                      ? 'rgba(153, 246, 228, 0.35)'
                      : 'rgba(6, 95, 70, 0.28)',
                    borderWidth: 1,
                  },
                ],
              ]}
            >
              <Ionicons
                name={getTabIcon(route.name, isFocused)}
                size={20}
                color={isFocused ? activeColor : inactiveColor}
              />
              {isFocused && (
                <Text
                  style={[styles.activeLabel, { color: activeColor }]}
                  numberOfLines={1}
                >
                  {route.name === "Qur'on" ? 'Qur’on' : route.name}
                </Text>
              )}
            </TouchableOpacity>
          );
        })}
      </LinearGradient>
      </View>
    </>
  );
};

export const AppNavigator: React.FC = () => {
  const { colors, isDark } = useTheme();
  const {
    city,
    setCity,
    cityPickerVisible,
    setCityPickerVisible,
    settingsModalVisible,
    setSettingsModalVisible,
  } = useApp();

  const navTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      background: colors.bg,
      card: colors.tabBarBg,
      text: colors.text,
      border: colors.tabBarBorder,
      primary: colors.primary,
    },
  };

  return (
    <NavigationContainer theme={navTheme}>
      <Tab.Navigator
        tabBar={(props) => <FloatingTabBar {...props} />}
        screenOptions={{
          headerShown: false,
        }}
      >
        <Tab.Screen name="Namoz" component={HomeScreen} />
        <Tab.Screen name="Qur'on" component={QuranScreen} />
        <Tab.Screen name="Qibla" component={QiblaScreen} />
        <Tab.Screen name="Taqvim" component={CalendarScreen} />
        <Tab.Screen name="Zikr" component={ZikrScreen} />
      </Tab.Navigator>

      <CityPickerModal
        visible={cityPickerVisible}
        selectedCity={city}
        onSelect={setCity}
        onClose={() => setCityPickerVisible(false)}
      />

      <SettingsModal
        visible={settingsModalVisible}
        onClose={() => setSettingsModalVisible(false)}
      />

      <OnboardingPermissionModal />
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  floatingOuter: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  floatingPill: {
    width: '100%',
    height: 64,
    borderRadius: 32,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    overflow: 'hidden',
    elevation: 16,
    shadowOpacity: 0.28,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
  },
  glassHighlight: {
    position: 'absolute',
    top: 0,
    left: 24,
    right: 24,
    height: 1,
  },
  tabItem: {
    height: 46,
    minWidth: 46,
    paddingHorizontal: 10,
    borderRadius: 23,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  tabItemActive: {
    paddingHorizontal: 15,
  },
  activeLabel: {
    fontSize: 12.5,
    fontWeight: '800',
  },
});
