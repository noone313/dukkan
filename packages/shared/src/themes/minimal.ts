import { z } from 'zod';

export const minimalThemeOptionsSchema = z
  .object({
    gridColumns: z.enum(['2', '3', '4']).default('3'),
    showSku: z.boolean().default(false),
    headerStyle: z.enum(['center', 'split']).default('center'),
  })
  .strict();

export type MinimalThemeOptions = z.infer<typeof minimalThemeOptionsSchema>;
