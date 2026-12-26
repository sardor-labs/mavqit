export interface ThemeColors {
  mode: 'light' | 'dark';
  bg: string;
  surface: string;
  surfaceAlt: string;
  primary: string;
  primaryDark: string;
  primaryLight: string;
  primaryText: string; // High-contrast text placed ON top of `primary`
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
  bg: '#F7F5F0',
  surface: '#FFFFFF',
  surfaceAlt: '#EFECE3',
  primary: '#A6781E',
  primaryDark: '#7C5710',
  primaryLight: '#C9962B',
  primaryText: '#FFFFFF',
  gold: '#C9962B',
  goldSoft: '#FDF5DE',
  goldText: '#8A5E0D',
  text: '#141519',
  textMuted: '#646873',
  border: 'rgba(166, 120, 30, 0.20)',
  danger: '#DC2626',
  success: '#059669',
  heroStart: '#141519',
  heroMid: '#1C1E26',
  heroEnd: '#252730',
  tabBarBg: 'rgba(255, 255, 255, 0.97)',
  tabBarBorder: 'rgba(166, 120, 30, 0.18)',
  cardShadow: 'rgba(20, 21, 25, 0.08)',
};

export const DARK_COLORS: ThemeColors = {
  mode: 'dark',
  bg: '#030305',
  surface: '#0B0C10',
  surfaceAlt: '#13151B',
  primary: '#E5B94C',
  primaryDark: '#B8861E',
  primaryLight: '#FDE68A',
  primaryText: '#090A0D',
  gold: '#E5B94C',
  goldSoft: 'rgba(229, 185, 76, 0.14)',
  goldText: '#F5D576',
  text: '#F8FAFC',
  textMuted: '#8E95A2',
  border: 'rgba(229, 185, 76, 0.22)',
  danger: '#F87171',
  success: '#34D399',
  heroStart: '#06070A',
  heroMid: '#0A0B0F',
  heroEnd: '#0F1016',
  tabBarBg: 'rgba(11, 12, 16, 0.96)',
  tabBarBorder: 'rgba(229, 185, 76, 0.24)',
  cardShadow: 'rgba(0, 0, 0, 0.65)',
};
