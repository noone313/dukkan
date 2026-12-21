import type { ThemeId } from '@dukkan/shared';

// FLAG: UI metadata only - which shelf a template sits on in the picker.
export type ThemeCategory = 'formal' | 'modern' | 'sector';

export const THEME_CATEGORY_LABELS: Record<ThemeCategory, { ar: string; en: string }> = {
  formal: { ar: 'رسمي', en: 'Formal' },
  modern: { ar: 'عصري', en: 'Modern' },
  sector: { ar: 'قطاعات', en: 'Sectors' },
};

export const THEME_CATEGORY: Record<ThemeId, ThemeCategory> = {
  meridian: 'formal',
  journal: 'formal',
  oasis: 'formal',
  mono: 'formal',
  minimal: 'modern',
  street: 'modern',
  souq: 'modern',
  bazaar: 'modern',
  bloom: 'modern',
  gallery: 'sector',
  market: 'sector',
  boutique: 'sector',
  food: 'sector',
  mall: 'sector',
};
