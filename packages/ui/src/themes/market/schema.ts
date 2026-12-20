// FIX: schema lives in @dukkan/shared so API and UI share one definition
import { marketThemeOptionsSchema } from '@dukkan/shared';

export const marketAppearanceSchema = marketThemeOptionsSchema;
export type MarketAppearance = import('@dukkan/shared').MarketThemeOptions;
