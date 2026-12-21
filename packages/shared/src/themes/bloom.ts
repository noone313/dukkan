import { z } from 'zod';

export const bloomThemeOptionsSchema = z
  .object({
    gridColumns: z.enum(['2', '3', '4']).default('3'),
    heroMode: z.enum(['float', 'plain']).default('float'),
    cardRound: z.enum(['soft', 'round']).default('round'),
  })
  .strict();

export type BloomThemeOptions = z.infer<typeof bloomThemeOptionsSchema>;
