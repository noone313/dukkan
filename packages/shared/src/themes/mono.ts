import { z } from 'zod';

export const monoThemeOptionsSchema = z
  .object({
    gridColumns: z.enum(['2', '3', '4']).default('3'),
    imageRatio: z.enum(['square', '4:5']).default('4:5'),
    showPromoBar: z.boolean().default(true),
  })
  .strict();

export type MonoThemeOptions = z.infer<typeof monoThemeOptionsSchema>;
