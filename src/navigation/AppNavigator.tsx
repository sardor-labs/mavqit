import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { DefaultTheme, DarkTheme, NavigationContainer } from '@react-navigation/native';
import {
  BottomTabBarProps,
  createBottomTabNavigator,
} from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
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
    default:
      return 'ellipse-outline';
  }
}

const DockedTabBar: React.FC<BottomTabBarProps> = ({
  state,
  navigation,
}) => {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  const barBg = isDark ? '#0B0E0D' : '#FFFFFF';
  const barBorder = isDark ? 'rgba(153, 246, 228, 0.14)' : colors.border;

  return (
    <View
      style={[
        styles.dockedBar,
        {
          backgroundColor: barBg,
          borderTopColor: barBorder,
          paddingBottom: Math.max(insets.bottom, 12),
        },
      ]}
    >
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
        const inactiveColor = isDark ? 'rgba(255, 255, 255, 0.54)' : colors.textMuted;
        const iconColor = isFocused ? activeColor : inactiveColor;
        const displayLabel = route.name === "Qur'on" ? 'Qur’on' : route.name;

        return (
          <TouchableOpacity
            key={route.key}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            activeOpacity={0.78}
            onPress={onPress}
            style={styles.tabItem}
          >
            <View
              style={[
                styles.tabIconPill,
                isFocused && {
                  backgroundColor: isDark
                    ? 'rgba(52, 211, 153, 0.16)'
                    : 'rgba(6, 95, 70, 0.12)',
                  borderColor: isDark
                    ? 'rgba(153, 246, 228, 0.30)'
                    : 'rgba(6, 95, 70, 0.24)',
                  borderWidth: 1,
                },
              ]}
            >
              {route.name === 'Zikr' ? (
                <MaterialCommunityIcons
                  name="dots-circle"
                  size={20}
                  color={iconColor}
                />
              ) : (
                <Ionicons
                  name={getTabIcon(route.name, isFocused)}
                  size={20}
                  color={iconColor}
                />
              )}
            </View>
            <Text
              style={[
                styles.tabLabel,
                {
                  color: iconColor,
                  fontWeight: isFocused ? '800' : '600',
                },
              ]}
              numberOfLines={1}
            >
              {displayLabel}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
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
        tabBar={(props) => <DockedTabBar {...props} />}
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
  dockedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    paddingTop: 8,
    paddingHorizontal: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabIconPill: {
    minWidth: 48,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  tabLabel: {
    fontSize: 10.5,
  },
});
