export const oasisTokens = {
  bg: '#ffffff',
  card: '#ffffff',
  fg: '#0b1220',
  muted: '#5b6472',
  border: '#e2e5e9',
  primary: '#0f7a3d',
  primaryFg: '#ffffff',
  accent: '#0b3d2e',
  accentFg: '#ffffff',
  radius: '12px',
  shadow: 'none',
  band: '#f3f4f6',
} as const;

export const oasisFonts = {
  displayAr: 'var(--font-readex)',
  displayEn: 'var(--font-space)',
  ar: ['tajawal', 'cairo', 'readex', 'plex'],
  en: ['dmSans', 'manrope', 'inter'],
} as const;

export const oasisPalette = {
  primary: ['#0f7a3d', '#0b5f2f', '#166534', '#14532d'],
  accent: ['#0b3d2e', '#134e4a', '#1f3d2b', '#0b1220'],
} as const;
