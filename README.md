# دكان — Dukkan

A production-quality, multi-tenant e-commerce store-builder (a smaller-scale Salla/Shopify
alternative). One codebase serves the platform landing page, a full merchant dashboard, four
switchable storefront themes, customer accounts, checkout and a super-admin console — fully
bilingual (Arabic RTL default, English) and currency-aware per store.

## Stack

| Layer | Choice |
| --- | --- |
| Monorepo | pnpm workspaces + Turborepo, TypeScript strict |
| Web | Next.js 15 App Router, React 19, Tailwind CSS 4 (CSS-first), Recharts, TanStack Table, RHF + Zod |
| API | NestJS 11 (REST + Swagger at `/api/docs`), Zod validation pipes, JWT in httpOnly cookies, argon2, RBAC |
| Data | PostgreSQL 16 + Drizzle ORM — pg-boss job queue + in-process LRU cache (no Redis) |
| Storage / Mail | Local-disk uploads served by the API (S3 optional), SMTP optional (console + DB logging) |
| Tests | Vitest (unit), Playwright (e2e: checkout → dashboard, theme preview) |

## Quick start (local, single setup)

Prerequisites: Node ≥ 20, pnpm 10 (`corepack enable`), Docker Desktop.

```bash
pnpm setup   # copies .env.example → .env, installs deps, starts PostgreSQL,
             # runs migrations and seeds demo data
pnpm dev     # web: http://localhost:3000  ·  api: http://localhost:4000/api
```

| Surface | URL |
| --- | --- |
| Platform / marketing | http://localhost:3000/ar · http://localhost:3000/en |
| Storefront (path mode) | http://localhost:3000/ar/s/aura |
| Storefront (subdomain mode, opt-in) | http://aura.localhost:3000 — requires `ENABLE_SUBDOMAINS=true` |
| Merchant dashboard | http://localhost:3000/ar/dashboard |
| Super admin | http://localhost:3000/ar/admin |
| API docs (Swagger) | http://localhost:4000/api/docs |

### Demo accounts (seeded)

| Role | Email | Password |
| --- | --- | --- |
| Super admin | `admin@dukkan.dev` | `Admin@1234` |
| Merchant — Aura (pro, IQD) | `owner@aura.dev` | `Merchant@1234` |
| Staff — Aura | `staff@aura.dev` | `Staff@1234` |
| Merchant — Sahara (free, USD) | `owner@sahara.dev` | `Merchant@1234` |
| Merchant — Maison Noir (pro, USD) | `owner@maison.dev` | `Merchant@1234` |
| Merchant — Noor (pending approval) | `owner@noor.dev` | `Merchant@1234` |
| Customer — Aura | `customer@aura.dev` | `Customer@1234` |

Seed contains 4 active stores (each with a different theme) plus one pending store, 30+
bilingual products, categories, pages, coupons (`WELCOME10`, `SAVE5K`), customers and orders
in every status. Demo photography is bundled under `apps/web/public/demo`.

## Try the key journeys

1. **Merchant adds a product** — log in as `owner@aura.dev` → *المنتجات* → add a bilingual
   product → it appears at `/ar/s/aura` and `/en/s/aura` immediately.
2. **Storefront checkout** — browse `aura`, add to cart, checkout with *الدفع عند الاستلام*;
   the order shows up under *الطلبات* in the dashboard and can move through
   `pending → paid → processing → shipped → delivered`.
3. **Templates** — dashboard → *المظهر*: pick among **Meridian** (search-first corporate
   retail), **Gallery** (fixed rail, visual-first editorial), **Market** (dense catalogue with
   a category sidebar) and **Journal** (story-led magazine), with a live preview
   (`?preview=1&theme=…`), then save. Each template has its own navigation, homepage
   composition, listing logic, product page, cart/checkout pattern and motion — see
   `docs/templates/` and `docs/screenshots/`.
4. **Approvals** — as super admin, approve the pending `noor` store or suspend `sahara`;
   a non-active store serves a branded “store unavailable” screen instead of content.
5. **WhatsApp order actions** — open any order to get a status-specific `wa.me` button
   (confirm, preparing, shipped with tracking number, delivered with review/product links),
   copy the order details as text, and use “Send WhatsApp to all pending orders” for a
   sequential tabbed batch. Message templates are editable per store in *Appearance*.
   See [docs/features.md](docs/features.md) for A1 details.
6. **Public order tracking** — orders receive a tracking code at checkout and customers
   can open `/track/{code}` to view status without email; WhatsApp messages link to it.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm setup` | One-shot local setup (env, deps, Docker services, migrate, seed) |
| `pnpm dev` | Start web + api with watch mode |
| `pnpm build` | Production build of all packages (Next standalone output) |
| `pnpm lint` / `pnpm typecheck` | ESLint (Next core-web-vitals) / TypeScript strict |
| `pnpm test` | Vitest unit suites (config, api utils, theme registry + WCAG contrast) |
| `pnpm e2e` | Playwright e2e (starts servers automatically; `PW_CHANNEL=chrome` reuses the installed browser instead of downloading Chromium) |
| `pnpm start` | Run the production build as one process (web + API) — requires `NEXT_STANDALONE=1 pnpm build` |
| `pnpm db:generate` / `db:migrate` / `db:seed` | Drizzle schema → SQL, apply, reseed |
| `node scripts/e2e-smoke.mjs` | API-level smoke run of the full flow against running servers |
| `node scripts/screenshots.mjs` | Regenerates the theme review matrix in `docs/screenshots/` |

## Repository layout

```
apps/web        Next.js app: platform, dashboard, admin, storefront (theme-driven)
apps/api        NestJS API: auth, merchant, storefront, cart, checkout, admin, public API
packages/db     Drizzle schema, migrations, seed
packages/ui     Shared UI + theme engine (@dukkan/ui/themes: atelier|meridian|obsidian|linen)
packages/config Pure logic: order state machine, coupons, money, slug, CSV
packages/shared Shared utilities (buildWhatsAppLink, phone normalization)
packages/i18n   ar/en message catalogs + translator
docs/           DECISIONS.md (architecture decisions), DEPLOYMENT.md, FINAL_REPORT.md
```

## Deployment

Production runs with **Node.js + PostgreSQL only**: one root `Dockerfile` builds web + API
into a single container, `docker-compose.prod.yml` is just `app` + `postgres`, and
migrations run automatically on boot. TLS and optional wildcard subdomains are documented
in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — see [.env.production.example](.env.production.example).

## Known limitations

Listed in detail in [docs/FINAL_REPORT.md](docs/FINAL_REPORT.md) — notably: refresh-token
rotation, single active store per dashboard session, Arabic shaping in PDF invoices,
mock payment provider, and BullMQ workers running inside the API container.
