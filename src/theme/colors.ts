/**
 * Centralised dark-mode design tokens for the SaaS UI.
 * Inspired by Stripe / Vercel / Linear dashboards.
 */

export const colors = {
  // Surfaces
  bg: '#0B0F19',
  bgElevated: '#101524',
  card: '#141A2A',
  cardElevated: '#1A2138',
  border: '#222A40',
  borderStrong: '#2E3955',

  // Text
  textPrimary: '#F5F7FB',
  textSecondary: '#A6ADBB',
  textMuted: '#6B7385',
  textInverse: '#0B0F19',

  // Brand / accents
  primary: '#7C5CFF', // violet
  primaryHover: '#9075FF',
  primarySoft: 'rgba(124, 92, 255, 0.15)',
  accent: '#22D3EE', // cyan
  accentSoft: 'rgba(34, 211, 238, 0.15)',

  // Semantic
  success: '#10B981',
  successSoft: 'rgba(16, 185, 129, 0.15)',
  warning: '#F59E0B',
  warningSoft: 'rgba(245, 158, 11, 0.15)',
  danger: '#EF4444',
  dangerSoft: 'rgba(239, 68, 68, 0.15)',
  info: '#3B82F6',
  infoSoft: 'rgba(59, 130, 246, 0.15)',

  // Misc
  overlay: 'rgba(0,0,0,0.55)',
  shimmer: 'rgba(255,255,255,0.04)',
} as const;

export const radius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 40,
} as const;

export const typography = {
  display: { fontSize: 32, fontWeight: '700' as const, letterSpacing: -0.5 },
  h1: { fontSize: 24, fontWeight: '700' as const, letterSpacing: -0.3 },
  h2: { fontSize: 20, fontWeight: '600' as const },
  h3: { fontSize: 17, fontWeight: '600' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  bodyStrong: { fontSize: 15, fontWeight: '600' as const },
  small: { fontSize: 13, fontWeight: '400' as const },
  smallStrong: { fontSize: 13, fontWeight: '600' as const },
  caption: { fontSize: 11, fontWeight: '500' as const, letterSpacing: 0.5 },
} as const;
