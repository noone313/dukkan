export const boutiqueTokens = {
  bg: '#faf7f2',
  card: '#fffdf9',
  fg: '#1c1a18',
  muted: '#6f665c',
  border: '#e8e0d5',
  primary: '#1c1a18',
  primaryFg: '#faf7f2',
  accent: '#7a6238',
  accentFg: '#fbf8f2',
  radius: '2px',
  shadow: '0 30px 70px -45px rgba(28, 26, 24, 0.4)',
  band: '#f1ebe2',
} as const;

export const boutiqueFonts = {
  displayAr: 'var(--font-amiri)',
  displayEn: 'var(--font-playfair)',
  ar: ['amiri', 'notoNaskh', 'readex', 'alexandria'],
  en: ['playfair', 'cormorant', 'inter', 'manrope'],
} as const;

export const boutiquePalette = {
  primary: ['#1c1a18', '#2b2825', '#3a342e', '#4a3f33'],
  accent: ['#7a6238', '#6b5630', '#a18456', '#5f4b2c'],
} as const;
