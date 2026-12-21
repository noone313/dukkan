import { z } from 'zod';

export const bazaarThemeOptionsSchema = z
  .object({
    gridColumns: z.enum(['2', '3', '4']).default('4'),
    showFilters: z.boolean().default(true),
    cardStyle: z.enum(['soft', 'outline']).default('soft'),
    headerTone: z.enum(['navy', 'light']).default('navy'),
  })
  .strict();

export type BazaarThemeOptions = z.infer<typeof bazaarThemeOptionsSchema>;
