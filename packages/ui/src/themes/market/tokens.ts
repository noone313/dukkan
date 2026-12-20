export const marketTokens = {
  bg: '#f3f5f6',
  card: '#ffffff',
  fg: '#1f272b',
  muted: '#5c6a70',
  border: '#dbe1e4',
  primary: '#1f4f4a',
  primaryFg: '#f4f8f7',
  accent: '#8a5d28',
  accentFg: '#fbf6ee',
  radius: '4px',
  shadow: '0 14px 34px -26px rgba(31, 39, 43, 0.55)',
  band: '#e9eef0',
} as const;

export const marketFonts = {
  displayAr: 'var(--font-plex)',
  displayEn: 'var(--font-manrope)',
  ar: ['plex', 'tajawal', 'alexandria'],
  en: ['manrope', 'inter', 'dmSans'],
} as const;

export const marketPalette = {
  primary: ['#1f4f4a', '#173b37', '#2a5f59', '#263238'],
  accent: ['#8a5d28', '#855a26', '#6e4a20', '#5f7066'],
} as const;
