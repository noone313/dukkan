// FIX: schema lives in @dukkan/shared so API and UI share one definition
import { journalThemeOptionsSchema } from '@dukkan/shared';

export const journalAppearanceSchema = journalThemeOptionsSchema;
export type JournalAppearance = import('@dukkan/shared').JournalThemeOptions;
