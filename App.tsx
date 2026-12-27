import React, { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { GlassSplashOverlay } from './src/components/GlassSplashOverlay';
import { AppProvider } from './src/context/AppContext';
import { AppNavigator } from './src/navigation/AppNavigator';
import { setupAlarmResponseListener } from './src/services/notifications';
import { checkAndApplySilentUpdate } from './src/services/otaUpdates';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';

const AppContent: React.FC = () => {
  const { isDark } = useTheme();
  const lastCheckRef = useRef<number>(0);

  useEffect(() => {
    lastCheckRef.current = Date.now();
    void checkAndApplySilentUpdate();
    const removeAlarmListener = setupAlarmResponseListener();

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && Date.now() - lastCheckRef.current > 2 * 60 * 1000) {
        lastCheckRef.current = Date.now();
        void checkAndApplySilentUpdate();
      }
    });

    return () => {
      removeAlarmListener();
      sub.remove();
    };
  }, []);

  return (
    <ErrorBoundary>
      <AppProvider>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <AppNavigator />
        <GlassSplashOverlay />
      </AppProvider>
    </ErrorBoundary>
  );
};

export default function App() {
  useFonts({
    ScheherazadeNew: require('./assets/fonts/ScheherazadeNew-Regular.ttf'),
  });

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppContent />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
