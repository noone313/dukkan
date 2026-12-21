import { z } from 'zod';

export const streetThemeOptionsSchema = z
  .object({
    marquee: z.boolean().default(true),
    gridColumns: z.enum(['2', '3', '4']).default('3'),
    badgeStyle: z.enum(['sticker', 'tag']).default('sticker'),
  })
  .strict();

export type StreetThemeOptions = z.infer<typeof streetThemeOptionsSchema>;
