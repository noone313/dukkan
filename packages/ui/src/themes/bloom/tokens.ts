export const bloomTokens = {
  bg: '#fffbfe',
  card: '#ffffff',
  fg: '#241f2e',
  muted: '#6f667c',
  border: '#f0e7f2',
  primary: '#7c3aed',
  primaryFg: '#ffffff',
  accent: '#be185d',
  accentFg: '#ffffff',
  radius: '20px',
  shadow: '0 8px 20px rgba(36, 31, 46, 0.07)',
  band: '#f6eefb',
} as const;

export const bloomFonts = {
  displayAr: 'var(--font-readex)',
  displayEn: 'var(--font-manrope)',
  ar: ['tajawal', 'readex', 'cairo', 'plex'],
  en: ['dmSans', 'manrope', 'inter'],
} as const;

export const bloomPalette = {
  primary: ['#7c3aed', '#6d28d9', '#9333ea', '#5b21b6'],
  accent: ['#be185d', '#9d174d', '#a21caf', '#831843'],
} as const;
