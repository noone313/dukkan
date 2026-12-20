// FIX: schema now lives in @dukkan/shared so API and UI share one definition
import { meridianThemeOptionsSchema } from '@dukkan/shared';

export const meridianAppearanceSchema = meridianThemeOptionsSchema;
export type MeridianAppearance = import('@dukkan/shared').MeridianThemeOptions;
