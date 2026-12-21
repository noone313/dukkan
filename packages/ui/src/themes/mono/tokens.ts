export const monoTokens = {
  bg: '#ffffff',
  card: '#ffffff',
  fg: '#111111',
  muted: '#6b6b6b',
  border: '#e5e5e5',
  primary: '#111111',
  primaryFg: '#ffffff',
  accent: '#111111',
  accentFg: '#ffffff',
  radius: '2px',
  shadow: 'none',
  band: '#f4f4f4',
} as const;

export const monoFonts = {
  displayAr: 'var(--font-plex)',
  displayEn: 'var(--font-manrope)',
  ar: ['plex', 'tajawal', 'cairo', 'readex'],
  en: ['manrope', 'inter', 'dmSans'],
} as const;

export const monoPalette = {
  primary: ['#111111', '#262626', '#3f3f3f', '#525252'],
  accent: ['#111111', '#404040', '#1f2937', '#4b5563'],
} as const;
