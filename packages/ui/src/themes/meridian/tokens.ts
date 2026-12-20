export const meridianTokens = {
  bg: '#f7f8f9',
  card: '#ffffff',
  fg: '#1b2430',
  muted: '#5b6472',
  border: '#dfe3e8',
  primary: '#1d3557',
  primaryFg: '#f7f9fb',
  accent: '#9c7c46',
  accentFg: '#fbf8f2',
  radius: '6px',
  shadow: '0 18px 44px -28px rgba(23, 38, 62, 0.35)',
  band: '#eef1f4',
} as const;

export const meridianFonts = {
  displayAr: 'var(--font-plex)',
  displayEn: 'var(--font-manrope)',
  ar: ['plex', 'tajawal', 'alexandria', 'readex'],
  en: ['manrope', 'inter', 'dmSans', 'space'],
} as const;

export const meridianPalette = {
  primary: ['#1d3557', '#142c46', '#2a4668', '#263238'],
  accent: ['#9c7c46', '#8a6d3b', '#b08968', '#5f7066'],
} as const;
