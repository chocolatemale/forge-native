export const Colors = {
  bg: '#06060D',
  bgCard: 'rgba(255,255,255,0.03)',
  bgElevated: '#0F0F1E',
  bgSheet: '#131325',

  primary: '#7C3AED',
  primaryLight: '#A78BFA',
  primaryDark: '#6D28D9',
  primaryMuted: 'rgba(139,92,246,0.15)',

  accent: '#9333EA',

  text: '#FFFFFF',
  textSecondary: 'rgba(255,255,255,0.6)',
  textTertiary: 'rgba(255,255,255,0.4)',
  textMuted: 'rgba(255,255,255,0.25)',

  border: 'rgba(255,255,255,0.07)',
  borderLight: 'rgba(255,255,255,0.12)',

  success: '#34D399',
  warning: '#FB923C',
  danger: '#EF4444',
  dangerLight: '#F87171',

  star: '#FBBF24',

  equipment: {
    yes: { bg: 'rgba(249,115,22,0.1)', border: 'rgba(249,115,22,0.3)', text: '#FDBA74' },
    no: { bg: 'rgba(52,211,153,0.08)', border: 'rgba(52,211,153,0.18)', text: '#6EE7B7' },
  },
} as const

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 28,
  full: 9999,
} as const

export const FontSize = {
  xs: 10,
  sm: 12,
  md: 14,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 30,
} as const
