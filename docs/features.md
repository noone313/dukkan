# Features — A1: WhatsApp deep links

Status: implemented and verified.

## Utility

`packages/shared/src/whatsapp.ts`

- `normalizeIraqiPhone(input)` converts local `07xxxxxxxxx` to `9647xxxxxxxxx`,
  accepts `00964...`/`+964...`, and passes through valid international numbers.
- `buildWhatsAppLink(phone, message)` returns `https://wa.me/{phone}?text={encoded}`
  or `null` for empty/invalid phone numbers.

Vitest coverage in `packages/shared/src/whatsapp.test.ts` includes local, international,
formatted/00-prefixed, empty, invalid, and Arabic-message cases.

## Order detail

`apps/web/.../dashboard/orders/[id]/order-detail-client.tsx`

- One WhatsApp action for the order's current status:
  - `pending` → confirm order (number, total, currency, status link)
  - `paid` / `processing` → being prepared
  - `shipped` → shipped with carrier tracking number + status link
  - `delivered` → delivered with review/status link + first product link
- Copy-order-details button beside the action.
- Messages come from per-store templates (Arabic and English) saved in
  `store_settings.whatsapp_templates`; defaults live in the i18n catalogs.

## Bulk pending messages

`orders-client.tsx`

- “Send WhatsApp to all pending orders” loads up to 100 pending orders with phone
  numbers and opens a sequential tabbed dialog with a popup-blocker warning.
- Each step has an explicit “Open in WhatsApp” action and Next/Finished controls.

## Appearance

`appearance-client.tsx`

- New “WhatsApp message templates” card with Arabic and English textareas for pending,
  processing, shipped, and delivered, plus a reset-to-default action. Changes are part
  of the normal Appearance save and audit trail.

## Data / API

- Migration `0003_whatsapp_templates` adds `store_settings.whatsapp_templates jsonb`.
- Settings PATCH/GET accept/return the template map (`apps/api/.../settings.controller.ts`).
- Order detail/list responses now include `store`, `whatsappTemplates`, order `phone`,
  and item `productSlug`.

## Tracking links

A2 adds `orders.tracking_code` (unique per store) and the public route
`/[locale]/s/[slug]/track/[code]`. Checkout generates a tracking code for every
new order; migration `0004_order_tracking_code` backfills existing orders. The
tracking page resolves an order by code alone (no email required) and shows the
order status, items, totals, address, payment, shipment and timeline. WhatsApp
messages use `/track/{code}` as the status/tracking URL, falling back to the
public order-status page only for legacy rows without a code.

## Verification

- `pnpm --filter @dukkan/shared test` — 6 passed.
- `pnpm test` — all unit suites passed.
- `pnpm --filter @dukkan/web build` / `typecheck` / `lint` — passed.
- `PW_CHANNEL=chrome pnpm exec playwright test` — 14 passed, including `e2e/whatsapp.spec.ts` covering
  the bulk dialog and order-detail quick action, and `e2e/tracking.spec.ts` covering public order lookup
  by tracking code.
- Manual browser smoke verified shipped and delivered messages include the tracking
  number/status URL and the delivered message includes the product URL.

---

# Theme Architecture & Meridian Spike

Status: reviewed and stabilized (ready for B-remaining with noted items).

## Shared Architecture

- `packages/ui/src/primitives/` — shared UI primitives (`ThemeButton`, `ThemeInput`, `ThemeBadge`, `Skeleton`).
- `packages/ui/src/themes/shared/` — `cssVars`, `logical` CSS helpers, `ThemeContext`/`ThemeProvider`, `ThemeShell`. Adopted by `apps/web/src/components/store/store-chrome.tsx` (Option A) for all storefront themes (`meridian`, `gallery`, `market`, `journal`, `boutique`).
- `packages/ui/src/themes/registry.ts` — `ThemeRegistry` and `themeRegistry` singleton, synchronized with `THEME_IDS`, which is derived from `THEME_OPTION_SCHEMAS` in `@dukkan/shared`. New themes: see `packages/ui/src/themes/README.md` (schema + registry entry + theme folder + UI map entry + options card labels).
- `packages/shared/src/appearance.ts` — canonical `AppearanceOverrides`, `RADIUS_STYLES`, `DEFAULT_APPEARANCE`, and validation helpers (`isValidHex`, `isValidRadiusStyle`, `isValidMotionLevel`, `resolveRadius`, `mergeAppearance`).
- Per-theme options: `store_settings.theme_options` (`jsonb`, migration `0005_condemned_exiles.sql`), validated per theme in `settings.controller.ts` via `THEME_OPTION_SCHEMAS` and configured in `appearance-client.tsx`.

## Meridian Theme (`packages/ui/src/themes/meridian/`)

- Modular structure: `index.tsx` (registrar + `ProductPage`), `layout.tsx` (`AnnouncementBar`, `Header`, `Footer`), `home.tsx` (`Hero`, `CategoryStrip`, `ProductCard`, `ProductGridSection`), `meta.ts`, `tokens.ts`, `schema.ts`.
- RTL/LTR safe via CSS logical classes (`start-*`, `ms-auto`, `text-start`, `rtl:rotate-180`) and `--st-*` CSS variables.
- Live preview supported via `?preview=1&theme=meridian&...` in `middleware.ts` and `getStoreConfig()` (read-only, never persisted).
- Theme options (`meridianThemeOptionsSchema`, `packages/shared/src/themes/meridian.ts`): `productView` (`split` default | `full`), `showFilters` (default `true`), `showReviews` (default `false`). Applied in `Home`/`ProductGridSection` and `ProductPage`.

## Gallery Theme (`packages/ui/src/themes/gallery/`)

- Modular structure: `index.tsx` (wiring only), `layout.tsx` (`AnnouncementBar`, `Header`, `Footer`, `MobileNav`), `home.tsx` (`Hero`, `CategoryStrip`, `ProductCard`, `ProductGridSection`, `Home`), `listing.tsx`, `product.tsx`, `meta.ts`, `tokens.ts`, `schema.ts`.
- Theme options (`galleryThemeOptionsSchema`, `packages/shared/src/themes/gallery.ts`, `.strict()` with defaults): `gridMode` (`uniform` default | `masonry`), `imageRatio` (`4:5` default | `1:1` | `3:4`), `priceVisibility` (`always` default | `hover`). Applied in `ProductCard`, grids (`ProductGridSection`, `Listing`), `Home` rail and `ProductPage` gallery. Live preview keys: `gridMode`, `imageRatio`, `priceVisibility`.

## Market Theme (`packages/ui/src/themes/market/`)

- Modular structure: `index.tsx` (wiring only), `layout.tsx` (`AnnouncementBar`, `Header`, `Footer`), `home.tsx` (`Hero`, `CategoryStrip`, `ProductCard`, `ProductGridSection`, `Home`), `listing.tsx`, `product.tsx`, `meta.ts`, `tokens.ts`, `schema.ts`.
- Theme options (`marketThemeOptionsSchema`, `packages/shared/src/themes/market.ts`, `.strict()` with defaults): `gridDensity` (`comfortable` default | `compact`), `showSidebar` (default `true`), `showDiscountBadge` (default `true`). Applied in `ProductCard`, `ProductGridSection`, `Home` and `Listing`. Live preview keys: `gridDensity`, `showSidebar`, `showDiscountBadge`.
- Shared options card: `apps/web/src/app/[locale]/dashboard/appearance/theme-options.tsx` renders the fields for the active theme from one `CARDS` map. E2E coverage: `e2e/gallery.spec.ts`, `e2e/market.spec.ts`.

## Journal Theme (`packages/ui/src/themes/journal/`)

- Modular structure (rebuilt from the 623-line monolith): `index.tsx` (wiring only), `layout.tsx` (`AnnouncementBar`, `Header`, `Footer`), `home.tsx` (`Hero`, `CategoryStrip`, `ProductCard`, `ProductGridSection`, `Home`), `listing.tsx`, `product.tsx`, `meta.ts`, `tokens.ts`, `schema.ts`. Default look is unchanged.
- Theme options (`journalThemeOptionsSchema`, `packages/shared/src/themes/journal.ts`, `.strict()` with defaults): `layoutStyle` (`editorial` default | `list`), `showAuthorByline` (default `false`), `featuredHero` (`on` default | `off`). Applied in `Listing` (editorial lead + staggered grid vs compact list rows, optional byline), `Home` (large lead pick vs plain grid) and `ProductPage` (optional byline under the title). Live preview keys: `layoutStyle`, `showAuthorByline`, `featuredHero`.

## Boutique Theme (`packages/ui/src/themes/boutique/`)

- Quiet-luxury fashion theme: ivory/black/muted-gold tokens, Amiri + Playfair serif display type, oversized imagery, generous whitespace, frameless product cards, minimal centered header/footer, mobile tab bar.
- Modular structure: `index.tsx` (wiring only), `layout.tsx` (`AnnouncementBar`, `Header`, `Footer`, `MobileNav`), `home.tsx` (`Hero`, `CategoryStrip`, `ProductCard`, `ProductGridSection`, `Home`), `listing.tsx`, `product.tsx`, `meta.ts`, `tokens.ts`, `schema.ts`.
- Theme options (`boutiqueThemeOptionsSchema`, `packages/shared/src/themes/boutique.ts`, `.strict()` with defaults): `heroStyle` (`fullscreen` default | `split`), `cardHover` (`zoom` default | `second-image`), `showQuickAdd` (default `true`). Applied in `Hero`, `ProductCard`, grids and `Listing`. Live preview keys: `heroStyle`, `cardHover`, `showQuickAdd`.
- E2E coverage: `e2e/journal.spec.ts`, `e2e/boutique.spec.ts`; variant-stock coverage: `e2e/variant-stock.spec.ts`.
