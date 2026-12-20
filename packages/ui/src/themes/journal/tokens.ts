export const journalTokens = {
  bg: '#f6f2e9',
  card: '#fbf8f1',
  fg: '#26251f',
  muted: '#6b665a',
  border: '#e0d9cb',
  primary: '#343d33',
  primaryFg: '#f6f2e9',
  accent: '#7c4034',
  accentFg: '#fbf4ef',
  radius: '10px',
  shadow: '0 26px 60px -40px rgba(38, 37, 31, 0.45)',
  band: '#efe9dc',
} as const;

export const journalFonts = {
  displayAr: 'var(--font-readex)',
  displayEn: 'var(--font-playfair)',
  ar: ['readex', 'alexandria', 'notoNaskh', 'amiri'],
  en: ['inter', 'manrope', 'dmSans'],
} as const;

export const journalPalette = {
  primary: ['#343d33', '#283025', '#49543f', '#5e5a4c'],
  accent: ['#7c4034', '#8c4a3c', '#633027', '#5e6a4f'],
} as const;
