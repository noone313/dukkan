// FIX: schema lives in @dukkan/shared so API and UI share one definition
import { boutiqueThemeOptionsSchema } from '@dukkan/shared';

export const boutiqueAppearanceSchema = boutiqueThemeOptionsSchema;
export type BoutiqueAppearance = import('@dukkan/shared').BoutiqueThemeOptions;
