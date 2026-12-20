# Adding a New Storefront Theme

1. Create a folder `packages/ui/src/themes/<id>/` with:
   - `meta.ts` — `id`, `name`, `tagline` (`ar`/`en`), `previewImage`.
   - `tokens.ts` — `tokens`, `fonts`, `palette`.
   - `schema.ts` — re-export the shared Zod schema (`<id>AppearanceSchema`) from `@dukkan/shared`; do not define it twice.
   - `layout.tsx` — `AnnouncementBar`, `Header`, `Footer` (and `MobileNav` if the theme has one).
   - `home.tsx` — `Hero`, `CategoryStrip`, `ProductCard`, `ProductGridSection` (and optional `Home`).
   - `listing.tsx` / `product.tsx` — optional, only when the theme customises them.
   - `index.tsx` — exports `ThemeDefinition` combining the above (wiring only, under 150 lines).
2. Add `<id>` to `THEME_IDS` in `packages/config/src/constants.ts`.
3. Register the theme in `THEMES` (and `themeRegistry`) in `packages/ui/src/themes/index.ts`.
4. Use CSS logical properties (`start-*`, `end-*`, `ms-*`, `me-*`, `text-start`) and `var(--st-*)` tokens only.
5. Run `pnpm -r test` and `pnpm -r typecheck` to verify `THEME_IDS` matches `themeRegistry` and WCAG AA contrast passes.

## Theme options (per-theme)

1. Define `<id>ThemeOptionsSchema` (Zod `.strict()` with `.default()` for every field) in `packages/shared/src/themes/<id>.ts` and export the type.
2. Register it in `packages/shared/src/themes/registry.ts` (`THEME_OPTION_SCHEMAS`) and export it from `packages/shared/src/index.ts`. API validation follows the registry automatically.
3. Re-export it from `themes/<id>/schema.ts` and from `themes/index.ts` (`THEME_SCHEMAS`).
4. Add the card fields to `CARDS` in `apps/web/src/app/[locale]/dashboard/appearance/theme-options.tsx`, add preview keys in `middleware.ts` + `getStoreConfig()`, and parse the options in the theme (`<id>AppearanceSchema.safeParse(store.themeOptions?.<id> ?? {})`).
5. Wire the theme into `appearance-client.tsx` (`OPTION_SCHEMAS`, `THEME_ORDER`, `ThemeId`), `settings.controller.ts` theme enum, `apps/web/src/lib/types.ts`, and `THEME_SCHEMAS` in `themes/index.ts`.
6. E2E specs that change appearance must call `appearanceIsolation()` from `e2e/appearance.ts` (snapshot/restore settings + cross-worker lock).
