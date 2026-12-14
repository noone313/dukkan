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

## D-017 Client/server boundary for the theme engine
Theme modules are `'use client'` (they use state and browser APIs). Server components may
render them but must not access their non-component exports — `getTheme()` called on the
server returns client-reference proxies and `theme.Hero` is then `undefined`. Therefore all
theme composition happens in client components: `StoreChrome` (chrome + CSS variables),
`StoreHomeSections` and `ProductCardGrid` (`components/store/theme-blocks.tsx`). Server pages
only fetch data and pass serializable props.

## D-018 Lightweight i18n instead of next-intl
Messages live in `packages/i18n/messages/{ar,en}.json` with a tiny dot-lookup translator
(`{var}` interpolation). Locale comes from the URL (`/ar|/en`), defaulting to the
`NEXT_LOCALE` cookie. This keeps RTL, formatting and SSR fully under our control without a
middleware-heavy library; adding a locale is: one JSON file + one entry in `SUPPORTED_LOCALES`.

## D-019 Live theme preview via request headers
`?preview=1&theme=…&color=…&fontAr=…` on the storefront is validated and turned into an
`x-store-preview` request header by `middleware.ts`. `getStoreConfig()` (React `cache()`d)
applies those overrides on top of the DB config for that render only — nothing is persisted,
and previews work on subdomains too. Saving happens only through the appearance form
(`PATCH /merchant/settings`).

## D-020 Production containers: Next standalone + Caddy
The web image uses Next's `output: 'standalone'` with `outputFileTracingRoot` at the repo
root so workspace packages are traced into `.next/standalone`. The API image keeps only
production dependencies at runtime; the build stage (with dev deps, including `drizzle-kit`)
is reused as a one-shot `migrate` service. Caddy fronts both services and handles wildcard
tenant subdomains (`*.DOMAIN → web`) with automatic TLS. Local storage uses SeaweedFS
(D-013); production uses MinIO for familiarity — both are S3-compatible behind the same
env vars.

## D-021 Store selection without layout searchParams
Next 15 layouts do not receive `searchParams`. The dashboard layout resolves the session
only; the client `DashShell` reads `?store=<slug>` via `useSearchParams()` and falls back to
the user's first membership. The merchant API independently authorizes the `x-store-id`
header against the JWT membership list, so the client cannot widen its own access.

## D-022 E2E strategy
Playwright specs target the two acceptance-critical journeys and rely on the seeded data:
`e2e/storefront.spec.ts` performs a real COD checkout and then verifies the order through
merchant API credentials, and asserts preview themes change computed `--st-bg` without
leaking into the saved theme. `scripts/e2e-smoke.mjs` is an API-level script covering the
broader flow (product CRUD → storefront visibility → cart → checkout → status transitions →
invoice → customer account → admin suspend/reactivate) for manual smoke runs.

## D-023 PostgreSQL is the only external service
Redis/BullMQ were removed. Background work uses **pg-boss** (schema `pgboss`) for emails,
webhooks and order jobs with exponential-backoff retries. When the queue cannot be reached
the service falls back to inline execution so user-facing flows never lose notifications.
The cache is a process-local LRU with TTL behind the same `CacheService` interface; the
per-store version counter keeps O(1) invalidation semantics unchanged.

## D-024 Local-disk storage with API delivery
`STORAGE_DRIVER=local` (default) writes uploads to `UPLOADS_DIR` and serves them at
`GET /api/files/stores/:store/:file` with immutable cache headers, MIME allowlisting and
strict filename validation. S3 remains selectable (`STORAGE_DRIVER=s3`) behind the same
interface. Media URLs stored in the DB are relative (`/api/files/…`), which works on every
host and tenancy mode; `PUBLIC_API_URL` can prefix them when an absolute URL is needed.

## D-025 Path-first tenancy
`/ar/s/<slug>` is the default and always available. Subdomains are opt-in through
`ENABLE_SUBDOMAINS=true`, inlined into the Next middleware at build time; the API uses the
same flag when building email/canonical links (`storeBaseUrl`). Canonicals and the sitemap
follow the active mode.

## D-026 One deployable image
The root `Dockerfile` builds the Next standalone server and the Nest API into a single
container; `scripts/start.mjs` launches both processes and forwards signals. Migrations run
automatically at API startup (`runMigrations`, retried while Postgres warms up). Production
compose is exactly `app` + `postgres` with `pgdata` and `uploads` volumes; TLS is delegated
to the host (Caddy snippet in DEPLOYMENT.md).

## D-027 Email is optional
With `SMTP_HOST` empty the mailer logs the message to the console and inserts it into
`email_log` (status `logged`). With SMTP configured, delivery failures are recorded and
rethrown so the pg-boss job retries. Checkout never blocks on email.

## D-028 Theme engine v2: bespoke themes, not color swaps
The four themes are full design systems: **Atelier** (editorial ivory/forest, serif display,
asymmetric hero, alternating grid), **Meridian** (navy/paper, two-tier mega header, spec
cards, trust strip), **Obsidian** (charcoal/champagne, cinematic full-bleed hero, floating
condensed header, hover-reveal cards) and **Linen** (oat/sage/terracotta, collage hero,
pill chips, soft cards, mobile tab bar). Each theme defines tokens (colors, radius, shadow,
display fonts), an approved font/palette set, and its own section components plus a
`ProductPage` composition. Adding a theme = one folder + one registry entry.

## D-029 Theme composition stays client-side
Theme modules remain `'use client'`; server pages pass serializable data only. Home sections
(`StoreHomeSections`), product cards (`ProductCardGrid`) and the full product page
(`ProductPageRenderer` → `theme.ProductPage`) are rendered through client boundaries.
`StoreChrome` computes CSS variables (`--st-*`), display fonts and `data-motion`, renders
announcement/header/footer, the shared cart drawer and the optional mobile nav.

## D-030 Merchant customization is bounded
Appearance settings now include theme, primary/accent colors (curated palette + restricted
picker; text contrast auto-corrected via WCAG luminance), approved font pairing per theme,
corner style (sharp/soft/round), motion level (full/reduced/off), section order and per-
section visibility. Settings live in `store_settings` (new columns + migration) and preview
instantly through validated `?preview=1&theme=…&accent=…&radius=…&motion=…&hidden=…`
overrides — nothing persists until Save.

## D-031 Motion system
Animation is CSS-first (transform/opacity only): scroll reveals via one IntersectionObserver,
marquee announcements, cinematic hero zoom, hover image swaps, animated underlines, fly-to-
cart micro-animation (Web Animations API), spring-like drawer slide. Every theme tunes
durations/eases; `data-motion="reduced|off"` and `prefers-reduced-motion` disable parallax,
zoom and marquee while keeping simple fades.

## D-032 Shopper utilities
A shared cart drawer opens from any header and syncs with the cart page; predictive search
filters by thumbnail; quick view fetches live detail and variants; recently viewed is stored
per store in localStorage; product pages show delivery/returns, mobile sticky buy bar and
related products. All components are keyboard accessible with visible focus rings and
logical CSS properties for RTL.

## D-033 Demo imagery is bundled
Seed photography is a curated set downloaded into `apps/web/public/demo` (perfume, skincare,
interior, ceramics, linen, books, office, leather, coffee, florals). This keeps screenshots,
CI and local demos deterministic and offline-safe, and gives every theme appropriate imagery
without third-party requests at runtime.

## D-034 Templates, not themes
Merchants now choose a **template** (Arabic: «قالب») — a complete storefront design, not a
colour skin. The user-facing term is "template"; the persistence column (`store_settings.theme`),
registry and CSS hooks keep the `theme` name internally to avoid a data migration. The engine
stays: one folder per template + one registry entry.

## D-035 Template contract extensions
`ThemeDefinition` gains three optional components so templates can replace whole page
experiences instead of reskinning shared ones: `Home` (bespoke homepage composition with
featured/latest feeds), `Listing` (own grid density, card anatomy, filter placement) and —
selected in the web app by template id — cart and checkout **layout variants** that share the
existing cart/checkout business logic (fetching, validation, coupons, submit) but render as
drawer-style panel, editable table, side sheet, single page, stepper or accordion. Meridian
keeps the generic composition; nothing is forced onto it.

## D-036 Template demo cast
The demo stores were remapped to suit each template: `sahara` → **Gallery** (handmade decor),
`aura` → **Journal** (perfume & skincare story), `maison` → **Meridian** (leather & timepieces,
general retail), and a new `watt` store → **Market** (electronics & tools, USD). `noor` remains
the pending-approval store. Market photography (electronics/tools) is bundled under
`apps/web/public/demo` from Unsplash like the rest of the demo set.

## D-037 No fabricated commerce data
Market's data-rich cards show real fields we store (SKU, stock, struck price, discount).
Ratings are not in the schema, so no synthetic scores are displayed; the product Reviews tab
ships an honest empty state. Filters use real category facet counts computed by the API.

## D-038 Template review loop found four structural fixes
Reviewing the first 80-shot matrix against the briefs changed real code, not just styling:
1. **Listing dispatch must happen on the client.** Reading `theme.Listing` inside the server
   page returned client-reference proxies without the extra component fields, so Journal and
   Gallery listing pages silently fell back to the generic grid. `ListingSwitch` (a client
   wrapper that receives the server-rendered fallback as children) now decides per template.
2. **Category imagery is mapped by category slug**, not a synthetic `cat-*` seed, and the
   electronics/tools keyword rules run before the generic `office`/editorial rules — Market
   products and category tiles now show headphones, keyboards, drills and tools instead of
   fashion stock.
3. **Carousel hero art follows the active product** (Market shows the keyboard deal with a
   keyboard photograph, not the store hero image).
4. **Overflow and key stability on mobile**: Journal/Gallery card header rows wrap instead of
   pushing the price 9 px past the viewport, Market deal rows dedupe shared featured/latest
   products, and Market finally requests `facets=true` (the earlier `facets=1` flag silently
   disabled the category counts).

## D-039 Cart and checkout differ by template, logic does not
The cart/checkout **presentation** is chosen per template in the web app while business logic
is shared (`useCart`, one checkout component with a `variant`): Meridian keeps the split
summary page and single form; Gallery renders a slide-over-style cart panel and a calm
single-page checkout; Market renders an editable data table and a four-step stepper with a
sticky summary; Journal renders a full-height side sheet and an accordion checkout with a
single place-order action. Cart drawer remains available everywhere as a quick peek.

## D-040 Performance budget after the template review
Lighthouse mobile on the production container initially scored **76** on the Market home
(LCP 7.5 s, 600 KiB). Two fixes moved it to **94/96** (home/product) at 355 KiB:
1. **No font preload headers.** `next/font` emitted `Link: …; rel=preload; as=font` for every
   imported family even inside `variable` classes, queueing ~250 KiB of unused Inter/Cairo/Plex
   before the hero image. All 14 fonts now set `preload: false`; families are fetched only when
   a template actually uses them, and platform fonts (Inter/Cairo) are scoped to non-storefront
   routes through a middleware `x-pathname` header + `headers()` in the locale layout.
2. **Priority images paint immediately.** `ThemedImage` no longer applies the skeleton fade to
   `priority` images, removing the render delay from the hero LCP. A `data-hydrated` marker on
   the storefront root also lets e2e wait for hydration before clicking add-to-cart.
