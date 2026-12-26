import { DayPrayerTimes } from '../types';

export type SkyPeriod = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface SkyTheme {
  period: SkyPeriod;
  labelUz: string;
  gradient: readonly [string, string, string, string];
  headerGradient: readonly [string, string, string];
  accent: string;
  isDaytime: boolean;
  showStars: boolean;
  horizonColor: string;
  badgeBg: string;
}

export const SKY_THEMES: Record<SkyPeriod, SkyTheme> = {
  fajr: {
    period: 'fajr',
    labelUz: 'Tonggi sukunat',
    gradient: ['#0B1026', '#1E2559', '#5B3770', '#B45309'],
    headerGradient: ['#0B1026', '#1E2559', '#4A2E63'],
    accent: '#FDE68A',
    isDaytime: false,
    showStars: true,
    horizonColor: '#F59E0B',
    badgeBg: 'rgba(253, 230, 138, 0.16)',
  },
  sunrise: {
    period: 'sunrise',
    labelUz: 'Quyosh chiqishi',
    gradient: ['#0C4A6E', '#0284C7', '#0EA5E9', '#D97706'],
    headerGradient: ['#0C4A6E', '#0369A1', '#0284C7'],
    accent: '#FEF08A',
    isDaytime: true,
    showStars: false,
    horizonColor: '#FBBF24',
    badgeBg: 'rgba(254, 240, 138, 0.18)',
  },
  dhuhr: {
    period: 'dhuhr',
    labelUz: 'Kunduzgi nur',
    gradient: ['#064E3B', '#047857', '#0D9488', '#14B8A6'],
    headerGradient: ['#064E3B', '#047857', '#0F766E'],
    accent: '#FDE68A',
    isDaytime: true,
    showStars: false,
    horizonColor: '#FDE68A',
    badgeBg: 'rgba(253, 230, 138, 0.16)',
  },
  asr: {
    period: 'asr',
    labelUz: 'Asr pallasi',
    gradient: ['#0F3D3E', '#1D5E5C', '#9A5B13', '#D97706'],
    headerGradient: ['#0F3D3E', '#1B5654', '#7C4D18'],
    accent: '#FDE68A',
    isDaytime: true,
    showStars: false,
    horizonColor: '#F59E0B',
    badgeBg: 'rgba(253, 230, 138, 0.18)',
  },
  maghrib: {
    period: 'maghrib',
    labelUz: 'Shom shafaqi',
    gradient: ['#1B1438', '#581C4F', '#B43E28', '#EA580C'],
    headerGradient: ['#1B1438', '#4F1A48', '#8E3323'],
    accent: '#FDBA74',
    isDaytime: false,
    showStars: true,
    horizonColor: '#FB923C',
    badgeBg: 'rgba(253, 186, 116, 0.18)',
  },
  isha: {
    period: 'isha',
    labelUz: 'Tungi osoyishtalik',
    gradient: ['#020912', '#061F1C', '#0A332C', '#0F4A3E'],
    headerGradient: ['#020912', '#061F1C', '#0A332C'],
    accent: '#FDE68A',
    isDaytime: false,
    showStars: true,
    horizonColor: '#34D399',
    badgeBg: 'rgba(52, 211, 153, 0.16)',
  },
};

export interface ActiveSkyState {
  theme: SkyTheme;
  /** 0..1 progress of sun across day sky or moon across night sky */
  celestialProgress: number;
  startLabel: string;
  endLabel: string;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10) || 0);
  return h * 60 + m;
}

function fallbackPeriodByHour(hour: number): SkyPeriod {
  if (hour >= 4 && hour < 6) return 'fajr';
  if (hour >= 6 && hour < 9) return 'sunrise';
  if (hour >= 9 && hour < 15) return 'dhuhr';
  if (hour >= 15 && hour < 17) return 'asr';
  if (hour >= 17 && hour < 19) return 'maghrib';
  return 'isha';
}

export function getActiveSkyState(
  today: DayPrayerTimes | null,
  now: Date = new Date()
): ActiveSkyState {
  if (!today) {
    const period = fallbackPeriodByHour(now.getHours());
    const theme = SKY_THEMES[period];
    const hourFrac = (now.getHours() + now.getMinutes() / 60) / 24;
    return {
      theme,
      celestialProgress: Math.max(0.05, Math.min(0.95, hourFrac)),
      startLabel: theme.isDaytime ? 'Quyosh' : 'Shom',
      endLabel: theme.isDaytime ? 'Shom' : 'Bomdod',
    };
  }

  const nowMin = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  const fajr = toMinutes(today.timings.Fajr);
  const sunrise = toMinutes(today.timings.Sunrise);
  const dhuhr = toMinutes(today.timings.Dhuhr);
  const asr = toMinutes(today.timings.Asr);
  const maghrib = toMinutes(today.timings.Maghrib);
  const isha = toMinutes(today.timings.Isha);

  let period: SkyPeriod;
  if (nowMin >= fajr && nowMin < sunrise) {
    period = 'fajr';
  } else if (nowMin >= sunrise && nowMin < Math.min(dhuhr, sunrise + 90)) {
    period = 'sunrise';
  } else if (nowMin >= sunrise && nowMin < asr) {
    period = 'dhuhr';
  } else if (nowMin >= asr && nowMin < maghrib) {
    period = 'asr';
  } else if (nowMin >= maghrib && nowMin < isha) {
    period = 'maghrib';
  } else {
    period = 'isha';
  }

  const theme = SKY_THEMES[period];

  // Daytime: Sun travels from Sunrise -> Maghrib
  if (nowMin >= sunrise && nowMin <= maghrib) {
    const span = Math.max(1, maghrib - sunrise);
    const p = (nowMin - sunrise) / span;
    return {
      theme,
      celestialProgress: Math.max(0.03, Math.min(0.97, p)),
      startLabel: `${today.timings.Sunrise} Quyosh`,
      endLabel: `${today.timings.Maghrib} Shom`,
    };
  }

  // Nighttime: Moon travels from Maghrib -> next Fajr/Sunrise
  const nightSpan = Math.max(1, 1440 - maghrib + sunrise);
  const elapsed = nowMin > maghrib ? nowMin - maghrib : 1440 - maghrib + nowMin;
  const p = elapsed / nightSpan;

  return {
    theme,
    celestialProgress: Math.max(0.03, Math.min(0.97, p)),
    startLabel: `${today.timings.Maghrib} Shom`,
    endLabel: `${today.timings.Sunrise} Quyosh`,
  };
}
