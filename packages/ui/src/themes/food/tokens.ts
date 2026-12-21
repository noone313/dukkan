export const foodTokens = {
  bg: '#fff8f0',
  card: '#ffffff',
  fg: '#2b1a12',
  muted: '#6d5647',
  border: '#f0dcc8',
  primary: '#b91c1c',
  primaryFg: '#fbfaf7',
  accent: '#d97706',
  accentFg: '#171614',
  radius: '16px',
  shadow: '0 18px 40px -24px rgba(120, 53, 15, 0.35)',
  band: '#ffedd5',
} as const;

export const foodFonts = {
  displayAr: 'var(--font-cairo)',
  displayEn: 'var(--font-nunito)',
  ar: ['cairo', 'tajawal', 'alexandria', 'readex'],
  en: ['dmSans', 'manrope', 'inter', 'space'],
} as const;

export const foodPalette = {
  primary: ['#b91c1c', '#991b1b', '#9a3412', '#7c2d12'],
  accent: ['#d97706', '#b45309', '#ca8a04', '#92400e'],
} as const;
