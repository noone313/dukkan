import { z } from 'zod';

export const meridianThemeOptionsSchema = z.object({
  productView: z.enum(['split', 'full']).default('split'),
  showFilters: z.boolean().default(true),
  showReviews: z.boolean().default(false),
});

export type MeridianThemeOptions = z.infer<typeof meridianThemeOptionsSchema>;
