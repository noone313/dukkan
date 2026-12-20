import type { z } from 'zod';
import { meridianThemeOptionsSchema } from './meridian';
import { galleryThemeOptionsSchema } from './gallery';
import { marketThemeOptionsSchema } from './market';
import { journalThemeOptionsSchema } from './journal';
import { boutiqueThemeOptionsSchema } from './boutique';

export {
  meridianThemeOptionsSchema,
  galleryThemeOptionsSchema,
  marketThemeOptionsSchema,
  journalThemeOptionsSchema,
  boutiqueThemeOptionsSchema,
};

export const THEME_OPTION_SCHEMAS = {
  meridian: meridianThemeOptionsSchema,
  gallery: galleryThemeOptionsSchema,
  market: marketThemeOptionsSchema,
  journal: journalThemeOptionsSchema,
  boutique: boutiqueThemeOptionsSchema,
} as const satisfies Record<string, z.ZodTypeAny>;

export type ThemeId = keyof typeof THEME_OPTION_SCHEMAS;
