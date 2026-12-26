import React from 'react';
import { DefaultTheme, DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CityPickerModal } from '../components/CityPickerModal';
import { SettingsModal } from '../components/SettingsModal';
import { useApp } from '../context/AppContext';
import { CalendarScreen } from '../screens/CalendarScreen';
import { DuasScreen } from '../screens/DuasScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { QiblaScreen } from '../screens/QiblaScreen';
import { TasbihScreen } from '../screens/TasbihScreen';
import { useTheme } from '../theme/ThemeContext';

const Tab = createBottomTabNavigator();

export const AppNavigator: React.FC = () => {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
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
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: isDark ? colors.gold : colors.primary,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarLabelStyle: {
            fontSize: 11.5,
            fontWeight: '700',
            marginTop: 1,
          },
          tabBarStyle: {
            backgroundColor: colors.tabBarBg,
            borderTopColor: colors.tabBarBorder,
            borderTopWidth: 1,
            height: 60 + insets.bottom,
            paddingTop: 6,
            paddingBottom: Math.max(8, insets.bottom),
          },
          tabBarIcon: ({ focused, color, size }) => {
            let iconName: keyof typeof Ionicons.glyphMap = 'time-outline';
            if (route.name === 'Namoz') {
              iconName = focused ? 'time' : 'time-outline';
            } else if (route.name === 'Taqvim') {
              iconName = focused ? 'calendar' : 'calendar-outline';
            } else if (route.name === 'Qibla') {
              iconName = focused ? 'compass' : 'compass-outline';
            } else if (route.name === 'Tasbeh') {
              iconName = focused ? 'radio-button-on' : 'radio-button-off';
            } else if (route.name === 'Duolar') {
              iconName = focused ? 'book' : 'book-outline';
            }
            return <Ionicons name={iconName} size={size - 1} color={color} />;
          },
        })}
      >
        <Tab.Screen name="Namoz" component={HomeScreen} />
        <Tab.Screen name="Taqvim" component={CalendarScreen} />
        <Tab.Screen name="Qibla" component={QiblaScreen} />
        <Tab.Screen name="Tasbeh" component={TasbihScreen} />
        <Tab.Screen name="Duolar" component={DuasScreen} />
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
    </NavigationContainer>
  );
};
