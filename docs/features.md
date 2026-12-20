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