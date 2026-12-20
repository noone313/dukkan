import { z } from 'zod';

export const galleryThemeOptionsSchema = z
  .object({
    gridMode: z.enum(['uniform', 'masonry']).default('uniform'),
    imageRatio: z.enum(['4:5', '1:1', '3:4']).default('4:5'),
    priceVisibility: z.enum(['always', 'hover']).default('always'),
  })
  .strict();

export type GalleryThemeOptions = z.infer<typeof galleryThemeOptionsSchema>;
