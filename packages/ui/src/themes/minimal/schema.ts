// FIX: schema lives in @dukkan/shared so API and UI share one definition
import { minimalThemeOptionsSchema } from '@dukkan/shared';

export const minimalAppearanceSchema = minimalThemeOptionsSchema;
export type MinimalAppearance = import('@dukkan/shared').MinimalThemeOptions;
