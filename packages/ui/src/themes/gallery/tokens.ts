export const galleryTokens = {
  bg: '#f4f1ec',
  card: '#faf8f4',
  fg: '#2b2a27',
  muted: '#6f6a62',
  border: '#ddd6cc',
  primary: '#3a3936',
  primaryFg: '#faf8f4',
  accent: '#96593f',
  accentFg: '#fbf7f2',
  radius: '2px',
  shadow: '0 24px 60px -42px rgba(43, 42, 39, 0.5)',
  band: '#ece7df',
} as const;

export const galleryFonts = {
  displayAr: 'var(--font-noto-naskh)',
  displayEn: 'var(--font-cormorant)',
  ar: ['notoNaskh', 'amiri', 'readex', 'alexandria'],
  en: ['inter', 'manrope', 'dmSans'],
} as const;

export const galleryPalette = {
  primary: ['#3a3936', '#2b2a27', '#4a4741', '#565049'],
  accent: ['#96593f', '#975c41', '#7c4a35', '#5f574c'],
} as const;
