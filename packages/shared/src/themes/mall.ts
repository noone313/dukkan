import { z } from 'zod';

export const mallThemeOptionsSchema = z
  .object({
    gridColumns: z.enum(['2', '3', '4']).default('4'),
    showCategoryCircles: z.boolean().default(true),
    rowStyle: z.enum(['carousel', 'grid']).default('carousel'),
  })
  .strict();

export type MallThemeOptions = z.infer<typeof mallThemeOptionsSchema>;
