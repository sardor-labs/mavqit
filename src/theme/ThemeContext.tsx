import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import { DARK_COLORS, LIGHT_COLORS, ThemeColors } from './colors';
import { readJSON, STORAGE_KEYS, writeJSON } from '../services/storage';

interface ThemeContextValue {
  mode: 'light' | 'dark';
  colors: ThemeColors;
  isDark: boolean;
  setThemeMode: (mode: 'light' | 'dark') => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'light',
  colors: LIGHT_COLORS,
  isDark: false,
  setThemeMode: () => {},
  toggleTheme: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemScheme = useColorScheme();
  const [mode, setMode] = useState<'light' | 'dark'>(systemScheme === 'dark' ? 'dark' : 'light');

  useEffect(() => {
    let mounted = true;
    readJSON<'light' | 'dark' | null>(STORAGE_KEYS.THEME, null).then((saved) => {
      if (mounted && (saved === 'light' || saved === 'dark')) {
        setMode(saved);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const setThemeMode = useCallback((next: 'light' | 'dark') => {
    setMode(next);
    void writeJSON(STORAGE_KEYS.THEME, next);
  }, []);

  const toggleTheme = useCallback(() => {
    setMode((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      void writeJSON(STORAGE_KEYS.THEME, next);
      return next;
    });
  }, []);

  const colors = mode === 'dark' ? DARK_COLORS : LIGHT_COLORS;

  return (
    <ThemeContext.Provider value={{ mode, colors, isDark: mode === 'dark', setThemeMode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
