import { z } from 'zod';

export const oasisThemeOptionsSchema = z
  .object({
    gridColumns: z.enum(['2', '3', '4']).default('4'),
    gridStyle: z.enum(['table', 'gallery']).default('table'),
    heroLayout: z.enum(['overlay', 'split']).default('overlay'),
    showFilters: z.boolean().default(true),
  })
  .strict();

export type OasisThemeOptions = z.infer<typeof oasisThemeOptionsSchema>;
