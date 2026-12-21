import { z } from 'zod';

export const souqThemeOptionsSchema = z
  .object({
    gridColumns: z.enum(['2', '3', '4']).default('4'),
    showFilters: z.boolean().default(true),
    cardStyle: z.enum(['bordered', 'flat']).default('bordered'),
    showDiscountBadge: z.boolean().default(true),
  })
  .strict();

export type SouqThemeOptions = z.infer<typeof souqThemeOptionsSchema>;
