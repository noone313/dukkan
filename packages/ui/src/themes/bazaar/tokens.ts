export const bazaarTokens = {
  bg: '#f4f5f7',
  card: '#ffffff',
  fg: '#111827',
  muted: '#5f6673',
  border: '#e3e6ea',
  primary: '#0f766e',
  primaryFg: '#ffffff',
  accent: '#b45309',
  accentFg: '#ffffff',
  radius: '10px',
  shadow: '0 2px 10px rgba(17, 24, 39, 0.06)',
  band: '#eef1f4',
} as const;

export const bazaarFonts = {
  displayAr: 'var(--font-cairo)',
  displayEn: 'var(--font-manrope)',
  ar: ['tajawal', 'cairo', 'plex', 'readex'],
  en: ['dmSans', 'inter', 'manrope'],
} as const;

export const bazaarPalette = {
  primary: ['#0f766e', '#115e59', '#0e7490', '#134e4a'],
  accent: ['#b45309', '#92400e', '#1e3a8a', '#7c2d12'],
} as const;
