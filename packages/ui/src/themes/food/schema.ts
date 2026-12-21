// FIX: schema lives in @dukkan/shared so API and UI share one definition
import { foodThemeOptionsSchema } from '@dukkan/shared';

export const foodAppearanceSchema = foodThemeOptionsSchema;
export type FoodAppearance = import('@dukkan/shared').FoodThemeOptions;
