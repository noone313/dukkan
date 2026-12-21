export const streetTokens = {
  bg: '#f5f4ef',
  card: '#ffffff',
  fg: '#0a0a0a',
  muted: '#4a4a44',
  border: '#0a0a0a',
  primary: '#0a0a0a',
  primaryFg: '#f5f4ef',
  accent: '#ff5a00',
  accentFg: '#0a0a0a',
  radius: '0px',
  shadow: '6px 6px 0 0 #0a0a0a',
  band: '#ebe9df',
} as const;

export const streetFonts = {
  displayAr: 'var(--font-tajawal)',
  displayEn: 'var(--font-space)',
  ar: ['tajawal', 'alexandria', 'readex', 'plex'],
  en: ['space', 'inter', 'dmSans', 'manrope'],
} as const;

export const streetPalette = {
  primary: ['#0a0a0a', '#1f1f1f', '#2e2e2b', '#3b3b36'],
  accent: ['#ff5a00', '#d4ff2a', '#25e0ff', '#ff3d8b'],
} as const;
