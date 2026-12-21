import { z } from 'zod';

export const foodThemeOptionsSchema = z
  .object({
    menuLayout: z.enum(['grid', 'list']).default('grid'),
    showCategoryTabs: z.boolean().default(true),
    priceStyle: z.enum(['badge', 'inline']).default('badge'),
  })
  .strict();

export type FoodThemeOptions = z.infer<typeof foodThemeOptionsSchema>;
