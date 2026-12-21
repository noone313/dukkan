export const minimalTokens = {
  bg: '#ffffff',
  card: '#ffffff',
  fg: '#18181b',
  muted: '#5f6068',
  border: '#e4e4e7',
  primary: '#18181b',
  primaryFg: '#ffffff',
  accent: '#2563eb',
  accentFg: '#ffffff',
  radius: '0px',
  shadow: 'none',
  band: '#f4f4f5',
} as const;

export const minimalFonts = {
  displayAr: 'var(--font-plex)',
  displayEn: 'var(--font-inter)',
  ar: ['plex', 'readex', 'cairo', 'tajawal'],
  en: ['inter', 'dmSans', 'manrope', 'space'],
} as const;

export const minimalPalette = {
  primary: ['#18181b', '#27272a', '#3f3f46', '#52525b'],
  accent: ['#2563eb', '#0f766e', '#b45309', '#111827'],
} as const;
