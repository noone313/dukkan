import { z } from 'zod';

export const boutiqueThemeOptionsSchema = z
  .object({
    heroStyle: z.enum(['fullscreen', 'split']).default('fullscreen'),
    cardHover: z.enum(['zoom', 'second-image']).default('zoom'),
    showQuickAdd: z.boolean().default(true),
  })
  .strict();

export type BoutiqueThemeOptions = z.infer<typeof boutiqueThemeOptionsSchema>;
