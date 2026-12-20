import { z } from 'zod';

export const journalThemeOptionsSchema = z
  .object({
    layoutStyle: z.enum(['editorial', 'list']).default('editorial'),
    showAuthorByline: z.boolean().default(false),
    featuredHero: z.enum(['on', 'off']).default('on'),
  })
  .strict();

export type JournalThemeOptions = z.infer<typeof journalThemeOptionsSchema>;
