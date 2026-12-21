# Adding a New Storefront Theme

Single source of truth: `THEME_OPTION_SCHEMAS` in `packages/shared/src/themes/registry.ts`. Everything below derives from it:
`THEME_IDS`, `themeIdSchema` (API settings enum), `THEME_SCHEMAS` (`@dukkan/ui/themes`), the options card order and schema lookup in `appearance-client.tsx`, the settings `theme` field type (`apps/web/src/lib/types.ts`), live-preview option parsing (`previewThemeOptions` in `getStoreConfig()`), the middleware preview pass-through, and the E2E restore defaults.

## Steps (only 5 places)

1. **Schema**: create `packages/shared/src/themes/<id>.ts` (`<id>ThemeOptionsSchema`, Zod `.strict()`, `.default()` on every field), export it from `packages/shared/src/index.ts`. Register it in `THEME_OPTION_SCHEMAS` (`packages/shared/src/themes/registry.ts`) — add `id` to the map and that is the only registry edit.
   - API validation, `THEME_IDS`, preview params and the settings enum follow automatically.
2. **Theme folder**: create `packages/ui/src/themes/<id>/` with `meta.ts`, `tokens.ts`, `schema.ts` (re-export the shared schema), `layout.tsx`, `home.tsx`, optional `listing.tsx`/`product.tsx`, and `index.tsx` (wiring only).
3. **UI registry**: add the theme to `THEMES` in `packages/ui/src/themes/index.ts` and to `themeRegistry` via that map. `THEME_SCHEMAS` and `THEME_IDS` need no edit.
4. **Options card (still manual, FLAG)**: add localized labels in `CARDS` (`apps/web/src/app/[locale]/dashboard/appearance/theme-options.tsx`). `Record<ThemeId, OptionsCardDef>` makes a missing card a typecheck error.
5. **Tests**: add schema tests in `packages/shared/src/themes/themes.test.ts`, theme behavior tests in `packages/ui/src/themes/themes.test.ts`, and an E2E spec that uses `appearanceIsolation()` from `e2e/appearance.ts`.

No edit needed in: `packages/config/src/constants.ts`, `apps/api/.../settings.controller.ts`, `apps/web/src/middleware.ts`, `apps/web/src/lib/storefront.ts`, `apps/web/src/lib/types.ts`, `appearance-client.tsx`, `e2e/appearance.ts`.

## Rules

- Use CSS logical properties (`start-*`, `end-*`, `ms-*`, `me-*`, `text-start`) and `var(--st-*)` tokens only.
- Use primitives `bare` (`ThemeButton`, `ThemeInput`, `ThemeBadge`); no raw buttons/inputs where a primitive exists.
- Parse theme options in the theme with `<id>AppearanceSchema.safeParse(store.themeOptions?.<id> ?? {})`.
- Run `pnpm -r test` and `pnpm -r typecheck`: the UI test fails if `THEMES` / `THEME_SCHEMAS` drift from `THEME_IDS` in shared, or if any palette color fails WCAG AA.
- E2E specs that change appearance must call `appearanceIsolation()` (snapshot/restore + cross-worker lock) and `authenticate()`.
