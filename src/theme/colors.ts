export interface ThemeColors {
  mode: 'light' | 'dark';
  bg: string;
  surface: string;
  surfaceAlt: string;
  primary: string;
  primaryDark: string;
  primaryLight: string;
  gold: string;
  goldSoft: string;
  goldText: string;
  text: string;
  textMuted: string;
  border: string;
  danger: string;
  success: string;
  heroStart: string;
  heroMid: string;
  heroEnd: string;
  tabBarBg: string;
  tabBarBorder: string;
  cardShadow: string;
}

export const LIGHT_COLORS: ThemeColors = {
  mode: 'light',
  bg: '#F3F7F4',
  surface: '#FFFFFF',
  surfaceAlt: '#E9F2EC',
  primary: '#065F46',
  primaryDark: '#064E3B',
  primaryLight: '#10B981',
  gold: '#C9962B',
  goldSoft: '#FEF3C7',
  goldText: '#92610A',
  text: '#0F2922',
  textMuted: '#526D65',
  border: '#DAE6DF',
  danger: '#DC2626',
  success: '#059669',
  heroStart: '#064E3B',
  heroMid: '#065F46',
  heroEnd: '#047857',
  tabBarBg: '#FFFFFF',
  tabBarBorder: '#DCE7E1',
  cardShadow: 'rgba(6, 78, 59, 0.08)',
};

export const DARK_COLORS: ThemeColors = {
  mode: 'dark',
  bg: '#051410',
  surface: '#0C231D',
  surfaceAlt: '#133129',
  primary: '#10B981',
  primaryDark: '#064E3B',
  primaryLight: '#34D399',
  gold: '#E5B94C',
  goldSoft: '#2E2511',
  goldText: '#F5D06C',
  text: '#ECFDF5',
  textMuted: '#92B3A8',
  border: '#1B3B32',
  danger: '#F87171',
  success: '#34D399',
  heroStart: '#04291F',
  heroMid: '#064031',
  heroEnd: '#07523E',
  tabBarBg: '#091B16',
  tabBarBorder: '#16332B',
  cardShadow: 'rgba(0, 0, 0, 0.35)',
};
