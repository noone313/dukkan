// FIX: schema lives in @dukkan/shared so API and UI share one definition
import { galleryThemeOptionsSchema } from '@dukkan/shared';

export const galleryAppearanceSchema = galleryThemeOptionsSchema;
export type GalleryAppearance = import('@dukkan/shared').GalleryThemeOptions;
