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

# A5: Abandoned carts + WhatsApp recovery

Status: implemented and verified.

## Capture and storage

- Carts remain server-side rows in `carts`/`cart_items` with a per-store httpOnly cookie (no third party, no Redis). A public rate-limited endpoint
  `POST /api/storefront/:slug/cart/capture` accepts `{ storeSlug, phone, name?, items }` (Zod in `packages/shared/src/abandoned-carts.ts`,
  Iraqi phone normalization, max 50 lines / 200 units) and upserts one open row per (store, canonical phone). Each store keeps at most
  `ABANDONED_STORE_OPEN_LIMIT` (1000) open carts; when a new open cart is captured, the oldest open carts are deleted until the cap is met.
- Prices and availability are re-read from `products`/`product_variants` for that store; client prices are stripped by Zod and ignored.
  Unknown/foreign products are skipped. `items` is a JSON snapshot (`productId`, `variantId`, names, qty, unitPrice) with no sensitive data.
- Migrations `0006_abandoned_carts` adds the table, the partial unique index for one open cart per (store, phone), and
  `(store_id, status, last_activity_at)`; `0007_abandoned_recovery_token` drops the old plaintext `recovery_token`/unique index,
  adds `recovery_token_hash` (unique while non-null) and `recovery_expires_at`. Links issued before `0007` are therefore invalid.
- A cart younger than 60 minutes (`ABANDONED_ACTIVE_MINUTES` in shared) is active, not abandoned; the merchant list and the
  “abandoned only” filter use that threshold.
- Checkout converts an open cart for the same normalized phone to `ordered` and links `order_id` in the order transaction.
  Capture is fire-and-forget on phone blur/debounce and before submit, so checkout is never blocked.

## Recovery

- Public route `/[locale]/s/[slug]/cart/recover/[token]` validates the token/store, re-checks current stock/prices, merges available
  items into the customer’s cart (skipping sold-out/deleted items with a clear notice) under 50 lines / 99 units per line /
  200 total units; skipped lines are reported with `LIMIT`. It hashes the presented token with SHA-256, rejects missing/expired tokens
  (`RECOVERY_INVALID`, 404) and ordered/dismissed carts (`RECOVERY_CONFLICT`), sets `status = recovered`, and redirects to the cart.
  The link is valid for 30 days from the last merchant contact; a new contact replaces the hash and invalidates the previous link.
- Invalid/expired/dismissed/ordered tokens show a friendly localized page with a store link (no 500s, no data leak). A dismissed cart
  cannot be contacted again (`CART_DISMISSED`).
- Cleanup (pg-boss queue `abandoned-cleanup`, daily `0 3 * * *` UTC) deletes `open`/`dismissed` carts older than 30 days and `ordered`
  carts older than 90 days; `recovered` rows are kept indefinitely for recovery support. Expired links stay rejected; cleanup does
  not revive them or delete recovered rows.

## Merchant

- `/[locale]/dashboard/abandoned-carts` (AR/EN, TanStack Table, server-paged) lists customer, items, total, last activity, status,
  contacted time; filters by status and “abandoned only”. “Recover via WhatsApp” renders the store’s `abandoned` template
  (`{customer}`, `{store}`, `{items}`, `{total}`, `{link}`) and opens `wa.me` using the server-generated `href`, records
  `contacted_at`, and returns the raw `link`/expiry to the screen; “Dismiss” sets `dismissed`. A second contact replaces the token,
  and contacting a dismissed cart returns `CART_DISMISSED`.
- Same RBAC/store scoping as orders (`StoreAccessGuard` + every query scoped by the session store id). A sidebar badge shows open carts.
- Migration/settings: `abandoned` was added to the WhatsApp template keys with Arabic/English defaults in the i18n catalogs and the
  Appearance template card.

## Privacy

- No cards, passwords, or other sensitive data; only a normalized phone, optional name, item snapshot, and status timestamps.
- Tokens are 32 random bytes (43-char base64url); only their SHA-256 hex hashes are stored, with a 30-day expiry. Merchant queries/
  actions are scoped to the session store; other stores get 404/not-found. Recovery never exposes another store’s data.

## Verification

- `pnpm --filter @dukkan/shared test` — 14 abandoned assertions pass (phone normalization, Zod capture, threshold, 30-day expiry/token,
  message rendering); full suite is 43 passed.
- `pnpm --filter @dukkan/api test` — 15 passed, including 3 maintenance tests: SHA-256 hashing, 1000-open-cart eviction of the oldest,
  and 30/90-day cleanup.
- `PW_CHANNEL=chrome pnpm exec playwright test e2e/abandoned-carts.spec.ts` — 10 passed: capture on phone entry, recovery restore,
  order conversion, invalid token, store isolation (list + dismiss), client price tampering, server-issued link, second-contact
  invalidation, expired friendly page, and ordered rejection.
- Full Playwright suite and unit suites pass; migration `0007` applies to a fresh `0000–0007` database and to a `0006` database
  (drops the plaintext column/index, leaves old rows with null hash/expires).

---

# A4: COD settlements (courier statement reconciliation)

- Merchant dashboard section; every query is scoped to the session store (`JwtAuthGuard + StoreAccessGuard`). Another store gets 404/not-found.
- Upload CSV/XLSX (max 5 MB, 5000 data rows) through `multipart`. The file is parsed in memory and never written to disk; only the extracted lines are stored.
- CSV: UTF-8 with/without BOM, `,` or `;` separators, quoted fields, Arabic-Indic digits and thousands separators. XLSX: first sheet through ExcelJS, cached formula results only (formulas are never evaluated).
- Column mapping: at least one reference column (order number, tracking code, phone) plus an amount column; optional courier status and delivery fee columns. Reference type is chosen per mapping and the last mapping per courier name is remembered in localStorage.
- Matching is limited to the store: `matched`, `amount_mismatch` (the difference is shown), `not_found` (missing reference, not a COD order, cancelled/refunded, not delivered, or the courier reports it returned), `duplicate` (same reference twice in the file, or several open orders for one phone), `already_settled`.
- Expected amount = the order total in integer IQD; amounts are compared as integers, never as floating point.
- Confirmation is one transaction: it marks only `matched` lines (and `amount_mismatch` lines when the merchant explicitly opts in) with `cod_settled_at` / `cod_settlement_id`, writes an audit-log entry, and rejects a second confirmation of the same file by hash. It does not change order, delivery, or payment status.
- The UI distinguishes “collected (by courier)” from “settled (merchant received)”: a confirmed settlement means the money reached the merchant.
- Drafts can be deleted, confirmed settlements cannot. Results can be exported as CSV from the wizard and the detail page.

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
