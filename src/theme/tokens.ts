export interface AppTheme {
  isDark: boolean;
  colors: {
    bg: string;
    surface: string;
    surfaceAlt: string;
    surfaceElevated: string;
    border: string;
    borderStrong: string;
    text: string;
    textSecondary: string;
    textMuted: string;
    primary: string;
    primarySoft: string;
    primaryDark: string;
    accent: string;
    accentSoft: string;
    emerald: string;
    emeraldSoft: string;
    amber: string;
    amberSoft: string;
    rose: string;
    roseSoft: string;
    violet: string;
    violetSoft: string;
    sky: string;
    skySoft: string;
    white: string;
    tabBarBg: string;
  };
  radius: {
    sm: number;
    md: number;
    lg: number;
    xl: number;
    pill: number;
  };
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
}

export const lightTheme: AppTheme = {
  isDark: false,
  colors: {
    bg: '#F5F7FB',
    surface: '#FFFFFF',
    surfaceAlt: '#F0F3FA',
    surfaceElevated: '#FFFFFF',
    border: '#E4E9F2',
    borderStrong: '#CFD8E8',
    text: '#0F172A',
    textSecondary: '#334155',
    textMuted: '#64748B',
    primary: '#1E2A5E',
    primarySoft: '#E8ECF8',
    primaryDark: '#131C42',
    accent: '#3B5BDB',
    accentSoft: '#EBF0FF',
    emerald: '#059669',
    emeraldSoft: '#DCFCE7',
    amber: '#D97706',
    amberSoft: '#FEF3C7',
    rose: '#DC2626',
    roseSoft: '#FEE2E2',
    violet: '#7C3AED',
    violetSoft: '#EDE9FE',
    sky: '#0284C7',
    skySoft: '#E0F2FE',
    white: '#FFFFFF',
    tabBarBg: '#FFFFFF',
  },
  radius: {
    sm: 8,
    md: 14,
    lg: 20,
    xl: 26,
    pill: 999,
  },
  spacing: {
    xs: 6,
    sm: 10,
    md: 16,
    lg: 22,
    xl: 30,
  },
};

export const darkTheme: AppTheme = {
  isDark: true,
  colors: {
    bg: '#0B1020',
    surface: '#131A2E',
    surfaceAlt: '#1B2440',
    surfaceElevated: '#1F2A4A',
    border: '#243052',
    borderStrong: '#33426B',
    text: '#F8FAFC',
    textSecondary: '#CBD5E1',
    textMuted: '#94A3B8',
    primary: '#6382FF',
    primarySoft: '#1E2A55',
    primaryDark: '#4C6EF5',
    accent: '#748FFC',
    accentSoft: '#1D2954',
    emerald: '#34D399',
    emeraldSoft: '#064E3B',
    amber: '#FBBF24',
    amberSoft: '#451A03',
    rose: '#F87171',
    roseSoft: '#450A0A',
    violet: '#A78BFA',
    violetSoft: '#2E1065',
    sky: '#38BDF8',
    skySoft: '#0C4A6E',
    white: '#FFFFFF',
    tabBarBg: '#10172A',
  },
  radius: {
    sm: 8,
    md: 14,
    lg: 20,
    xl: 26,
    pill: 999,
  },
  spacing: {
    xs: 6,
    sm: 10,
    md: 16,
    lg: 22,
    xl: 30,
  },
};

export function getBandColor(band: number, theme: AppTheme): string {
  if (band >= 7.5) return theme.colors.emerald;
  if (band >= 6.5) return theme.colors.accent;
  if (band >= 5.5) return theme.colors.amber;
  return theme.colors.rose;
}

export function getBandSoftBg(band: number, theme: AppTheme): string {
  if (band >= 7.5) return theme.colors.emeraldSoft;
  if (band >= 6.5) return theme.colors.accentSoft;
  if (band >= 5.5) return theme.colors.amberSoft;
  return theme.colors.roseSoft;
}
