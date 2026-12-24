# Adding a New Storefront Theme

Single source of truth: `THEME_OPTION_SCHEMAS` in `packages/shared/src/themes/registry.ts`. Everything below derives from it:
`THEME_IDS`, `themeIdSchema` (API settings enum), `THEME_SCHEMAS` (`@dukkan/ui/themes`), the options card order and schema lookup in `appearance-client.tsx`, the settings `theme` field type (`apps/web/src/lib/types.ts`), live-preview option parsing (`previewThemeOptions` in `getStoreConfig()`), the middleware preview pass-through, and the E2E restore defaults.

## Variation matrix (required)

A new theme must differ from every existing one on **at least 4 axes**: navigation shape (top rows /
centered logo / sidebar / bottom bar / mega menu / icon-only), hero shape (full-bleed / split / bento /
slider / none / promo banner), grid and card (masonry / uniform / horizontal list / bento / carousel /
few large cards), typography (serif / grotesque / geometric / condensed / mono accent), palette
temperature (dark / warm light / cool light / bold colour / neutral / pastel), density (calm and airy
vs dense) and motion (none / smooth / bold, always honouring `prefers-reduced-motion`).
Candidates and their batch plan live in `docs/theme-research.md`.

## Steps (only 6 places)

1. **Schema**: create `packages/shared/src/themes/<id>.ts` (`<id>ThemeOptionsSchema`, Zod `.strict()`, `.default()` on every field), export it from `packages/shared/src/index.ts`. Register it in `THEME_OPTION_SCHEMAS` (`packages/shared/src/themes/registry.ts`) — add `id` to the map and that is the only registry edit.
   - API validation, `THEME_IDS`, preview params and the settings enum follow automatically.
2. **Theme folder**: create `packages/ui/src/themes/<id>/` with `meta.ts`, `tokens.ts`, `schema.ts` (re-export the shared schema), `layout.tsx`, `home.tsx`, optional `listing.tsx`/`product.tsx`, and `index.tsx` (wiring only).
3. **UI registry**: add the theme to `THEMES` in `packages/ui/src/themes/index.ts` and to `themeRegistry` via that map. `THEME_SCHEMAS` and `THEME_IDS` need no edit.
4. **Options card (still manual, FLAG)**: add localized labels in `CARDS` (`apps/web/src/app/[locale]/dashboard/appearance/theme-options.tsx`). `Record<ThemeId, OptionsCardDef>` makes a missing card a typecheck error.
5. **Picker shelf**: add the theme to `THEME_CATEGORY` in `apps/web/src/app/[locale]/dashboard/appearance/theme-catalog.ts` (formal / modern / sector). `Record<ThemeId, ...>` makes a missing entry a type error.
6. **Tests**: add schema tests in `packages/shared/src/themes/themes.test.ts` and theme behavior tests in `packages/ui/src/themes/themes.test.ts`. Rendering, RTL/LTR, 390px overflow, product-to-cart and schema round-trips are covered automatically by `e2e/themes-matrix.spec.ts` for every `THEME_IDS` entry; add a dedicated spec only for behaviour unique to the theme (with `appearanceIsolation()` from `e2e/appearance.ts`).

No edit needed in: `packages/config/src/constants.ts`, `apps/api/.../settings.controller.ts`, `apps/web/src/middleware.ts`, `apps/web/src/lib/storefront.ts`, `apps/web/src/lib/types.ts`, `appearance-client.tsx`, `e2e/appearance.ts`.

## Rules

- **Storefront texts**: every visible string must come from the catalog (`packages/shared/src/storefront-texts.ts`) via `useTheme().t('key')`. Reuse an exact-match `storefront.*` key first; otherwise add `theme.<id>.*` keys with a short Arabic description, default ar/en equal to the current copy, and `maxLength`. Shared pieces (`shared.tsx`, `CartDrawer`, `apps/web/src/components/store/*`) use `storefront.*` keys. No hardcoded UI strings — the guard `audit.test.ts` checks every `THEME_IDS` folder automatically.
- Use CSS logical properties (`start-*`, `end-*`, `ms-*`, `me-*`, `text-start`) and `var(--st-*)` tokens only.
- Use primitives `bare` (`ThemeButton`, `ThemeInput`, `ThemeBadge`); no raw buttons/inputs where a primitive exists.
- Parse theme options in the theme with `<id>AppearanceSchema.safeParse(store.themeOptions?.<id> ?? {})`.
- Run `pnpm -r test` and `pnpm -r typecheck`: the UI test fails if `THEMES` / `THEME_SCHEMAS` drift from `THEME_IDS` in shared, or if any palette color fails WCAG AA.
- E2E specs that change appearance must call `appearanceIsolation()` (snapshot/restore + cross-worker lock) and `authenticate()`.
