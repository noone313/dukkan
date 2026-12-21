// FIX: schema lives in @dukkan/shared so API and UI share one definition
import { streetThemeOptionsSchema } from '@dukkan/shared';

export const streetAppearanceSchema = streetThemeOptionsSchema;
export type StreetAppearance = import('@dukkan/shared').StreetThemeOptions;
