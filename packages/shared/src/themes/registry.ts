import { z } from 'zod';
import { meridianThemeOptionsSchema } from './meridian';
import { galleryThemeOptionsSchema } from './gallery';
import { marketThemeOptionsSchema } from './market';
import { journalThemeOptionsSchema } from './journal';
import { boutiqueThemeOptionsSchema } from './boutique';
import { streetThemeOptionsSchema } from './street';
import { minimalThemeOptionsSchema } from './minimal';
import { foodThemeOptionsSchema } from './food';
import { souqThemeOptionsSchema } from './souq';
import { oasisThemeOptionsSchema } from './oasis';
import { bazaarThemeOptionsSchema } from './bazaar';
import { monoThemeOptionsSchema } from './mono';
import { bloomThemeOptionsSchema } from './bloom';
import { mallThemeOptionsSchema } from './mall';

export {
  meridianThemeOptionsSchema,
  galleryThemeOptionsSchema,
  marketThemeOptionsSchema,
  journalThemeOptionsSchema,
  boutiqueThemeOptionsSchema,
  streetThemeOptionsSchema,
  minimalThemeOptionsSchema,
  foodThemeOptionsSchema,
  souqThemeOptionsSchema,
  oasisThemeOptionsSchema,
  bazaarThemeOptionsSchema,
  monoThemeOptionsSchema,
  bloomThemeOptionsSchema,
  mallThemeOptionsSchema,
};

// Single source of truth: every theme registration derives from this map.
export const THEME_OPTION_SCHEMAS = {
  meridian: meridianThemeOptionsSchema,
  gallery: galleryThemeOptionsSchema,
  market: marketThemeOptionsSchema,
  journal: journalThemeOptionsSchema,
  boutique: boutiqueThemeOptionsSchema,
  street: streetThemeOptionsSchema,
  minimal: minimalThemeOptionsSchema,
  food: foodThemeOptionsSchema,
  souq: souqThemeOptionsSchema,
  oasis: oasisThemeOptionsSchema,
  bazaar: bazaarThemeOptionsSchema,
  mono: monoThemeOptionsSchema,
  bloom: bloomThemeOptionsSchema,
  mall: mallThemeOptionsSchema,
} as const satisfies Record<string, z.ZodTypeAny>;

export type ThemeId = keyof typeof THEME_OPTION_SCHEMAS;

export const THEME_IDS = Object.keys(THEME_OPTION_SCHEMAS) as [ThemeId, ...ThemeId[]];

export const themeIdSchema = z.enum(THEME_IDS);

export function themeOptionDefaults(id: ThemeId): Record<string, unknown> {
  return THEME_OPTION_SCHEMAS[id].parse({}) as Record<string, unknown>;
}

// Live-preview query params: any key declared in any theme schema is accepted
// as a string and coerced to the schema's enum/boolean type.
export function previewThemeOptions(
  params: Record<string, string | undefined>,
): Partial<Record<ThemeId, Record<string, unknown>>> {
  const out: Partial<Record<ThemeId, Record<string, unknown>>> = {};
  for (const id of THEME_IDS) {
    const shape = THEME_OPTION_SCHEMAS[id].shape as Record<string, z.ZodTypeAny>;
    const picked: Record<string, unknown> = {};
    for (const [key, field] of Object.entries(shape)) {
      const raw = params[key];
      if (raw === undefined) continue;
      const inner = field instanceof z.ZodDefault ? field._def.innerType : field;
      if (inner instanceof z.ZodEnum) {
        if (inner.options.includes(raw)) picked[key] = raw;
      } else if (inner instanceof z.ZodBoolean) {
        if (raw === 'true' || raw === 'false') picked[key] = raw === 'true';
      }
    }
    if (Object.keys(picked).length) out[id] = picked;
  }
  return out;
}
