# Architecture Decisions — Dukkan

## D-001 Monorepo versions
Latest majors at build time (Dec 2026) include Next 16 / Nest 12 / TypeScript 7, which have
breaking changes that outweigh their benefit for a one-shot delivery. We pin **Next 15.5,
React 19.1, NestJS 11, TypeScript 5.9, Tailwind CSS 4.3, Drizzle 0.45, next-intl 4** —
current supported stable lines. Upgrade path documented in final report.

## D-002 Postgres host port 5433
The dev machine already runs PostgreSQL 19 on 5432. docker-compose maps Postgres to
**5433** so `pnpm setup` is conflict-free. `DATABASE_URL` in `.env.example` matches.

## D-003 Same-origin API access via Next rewrite
The browser calls `/api/*` on the web app, which Next rewrites to the NestJS API
(`http://localhost:4000/api/*`). Benefits: no CORS issues in the browser, httpOnly auth
cookies work on both `localhost` and `*.localhost` subdomains. CORS is still enabled on
the API for direct integrations.

## D-004 Tenant resolution
Storefront lives at `apps/web/app/[locale]/s/[slug]/…`. Middleware maps
`<slug>.localhost:3000/<rest>` → rewrite to `/<locale>/s/<slug>/<rest>` (URL stays clean),
and the path fallback `/s/<slug>` works on bare localhost. The API always receives the slug
in the path, so it never parses Host headers.

## D-005 Auth model
- Merchant/admin users: JWT access (15 min) + refresh (7 days) in httpOnly cookies;
  both stateless. Logout clears cookies. Refresh rotation of secrets is listed as a known
  limitation.
- Customers are per-store accounts (`customers` table) with distinct cookies
  (`customer_access`/`customer_refresh`) so a storefront login never collides with a
  merchant session on the path fallback.
- Merchant JWT carries the membership list `[{storeId, role}]`; the dashboard sends the
  active store via `x-store-id` header (single-membership UI for now).

## D-006 Approvals & plans
Registration creates a `pending` store. Only `active` stores are served; `suspended` or
`pending` stores get a branded "store unavailable" screen and API 403 (`STORE_INACTIVE`).
Plans are static (`free`: 25 products / 1 staff, `pro`: unlimited) enforced server-side;
admins assign plans per store. A `plans` table was not needed for a two-tier model.

## D-007 Payments / shipping / email / storage are mockable
`PaymentProvider` interface with `MockCardProvider` (Luhn-free simulation; card ending
`0000` fails) and COD. Shipping is a flat-fee method table per store (no carrier API).
Email goes through BullMQ → nodemailer → Mailpit. Storage is S3-compatible (SeaweedFS) behind
`@aws-sdk/client-s3`. Real providers plug in via env/service swap only.

## D-008 Search
Storefront search uses Postgres `ILIKE` on bilingual names/SKU plus trigram-friendly
indexes. Good enough for local scale; swap to Postgres full-text/Meilisearch later.

## D-009 Caching
Redis cache-aside for storefront catalog reads. Keys embed a per-store `version` counter;
any merchant mutation bumps the counter — O(1) invalidation without key scanning.

## D-010 Theme engine
Each theme is a folder in `packages/ui/src/themes/<id>/index.tsx` exporting design tokens
(CSS variables) and section components (header, hero, product card, footer, etc.).
Storefront layout loads the theme by `store_settings.theme`; customization (primary color,
fonts, hero, section order) comes from DB and renders through CSS variables — new theme =
drop a folder + register it in `themes/index.ts`, no rebuild logic elsewhere.

## D-011 Bilingual content
Products/categories/pages carry `*_ar`/`*_en` columns (fixed two locales matches the spec;
a translations table is overkill for 2 languages). Dates/numbers/currency formatted per
locale via Intl with latin digits for `ar` to keep prices legible
(`ar-…-u-nu-latn`).

## D-012 Invoices
PDFKit-generated, English labels + latin digits (Arabic shaping in PDFs needs embedded
fonts; storefront shows the fully localized HTML invoice view). Listed as limitation.

## D-013 Uploads
MinIO images were removed from Docker Hub/quay, so the stack uses **SeaweedFS**
(`chrislusf/seaweedfs`, S3 gateway on `:8333`) with identity config in
`docker/seaweedfs-s3.json`. Merchant uploads go through the API (multer memory storage →
S3 PutObject, 25 MB cap, image mime allowlist). The API creates the `dukkan-media` bucket
on boot (`StorageService.onModuleInit`). The `anonymous` identity has plain `Read` (object
GET only in this version); bucket listing stays private. `Read:GetObject` sub-action
strings are not honored by the current server build — use the broad action.

## D-014 Seeded product images
Seed data references deterministic `picsum.photos` URLs so every clean setup has real
imagery instantly. Merchant-uploaded images go to SeaweedFS. The UI degrades gracefully to a
token-colored placeholder if an image fails.

## D-015 Testing scope
Vitest covers pure logic (money, coupons, status transitions, slug/csv utils, theme
registry, API-key hashing). Playwright covers the two acceptance-critical journeys
(storefront checkout → dashboard; theme switch). PDF/export/webhook transports are mocked
in tests.

## D-016 Email & webhook workers
BullMQ processors run inside the API process (single container) for local simplicity;
`docs/DEPLOYMENT.md` explains splitting into a worker service for production.
