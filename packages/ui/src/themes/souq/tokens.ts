export const souqTokens = {
  bg: '#fffdfa',
  card: '#ffffff',
  fg: '#1f1a17',
  muted: '#6b615a',
  border: '#eadfd6',
  primary: '#b42318',
  primaryFg: '#ffffff',
  accent: '#16653f',
  accentFg: '#ffffff',
  radius: '10px',
  shadow: '0 1px 2px rgba(31, 26, 23, 0.06)',
  band: '#f7f0e9',
} as const;

export const souqFonts = {
  displayAr: 'var(--font-alexandria)',
  displayEn: 'var(--font-space)',
  ar: ['tajawal', 'cairo', 'readex', 'plex'],
  en: ['dmSans', 'manrope', 'inter'],
} as const;

export const souqPalette = {
  primary: ['#b42318', '#8f1d14', '#c2410c', '#7a2e2e'],
  accent: ['#16653f', '#14532d', '#3f6212', '#1f6f43'],
} as const;
