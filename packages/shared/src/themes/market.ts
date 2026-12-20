import { z } from 'zod';

export const marketThemeOptionsSchema = z
  .object({
    gridDensity: z.enum(['comfortable', 'compact']).default('comfortable'),
    showSidebar: z.boolean().default(true),
    showDiscountBadge: z.boolean().default(true),
  })
  .strict();

export type MarketThemeOptions = z.infer<typeof marketThemeOptionsSchema>;
