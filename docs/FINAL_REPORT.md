# Dukkan — Final Report

## What was built

A complete, multi-tenant e-commerce store-builder platform, local-first and
deployment-ready, in a pnpm + Turborepo monorepo at the repository root.

| Area | Delivered |
| --- | --- |
| **Platform** | Landing page (ar/en), registration → pending store approval flow, auth (login, register, forgot/reset password) |
| **Merchant dashboard** | Overview with KPIs and chart, products (bilingual CRUD, variants, images, CSV import/export, bulk actions), categories, orders (status machine, shipment notes, PDF invoice), customers, coupons, CMS pages, shipping methods, payment methods, staff, settings, appearance studio |
| **Storefront** | Home (configurable section order), listings with search/sort/category/pagination, product detail (gallery, variants, stock), cart, single-page checkout (COD + mock card, coupons), order confirmation + lookup, customer accounts (orders, addresses, profile), CMS pages, RTL/LTR and IQD/USD |
| **Theme engine** | 4 themes (Minimal, Modern, Luxury, Fresh) as drop-in folders with tokens + section components; per-store theme, primary color, fonts, hero, announcements, section order; live preview through signed-down query overrides; instant switching |
| **Super admin** | Platform KPIs, store list with filters, approve/suspend/reactivate, plan assignment (free/pro), audit log; pending/suspended stores are invisible to the storefront |
| **API** | NestJS 11 REST with Swagger (`/api/docs`), Zod-validated DTOs, JWT httpOnly cookies (merchant/admin + separate customer cookies), argon2, RBAC + store-access guards, throttling, Redis cache-aside with O(1) invalidation, BullMQ email queue (Mailpit), S3 uploads (SeaweedFS), mock payment provider, public API keys, health endpoints |
| **Quality** | ESLint 9 flat config (Next core-web-vitals + react-hooks), TypeScript strict with `noUncheckedIndexedAccess`, Vitest unit suites, Playwright e2e, API smoke script |
| **Ops** | Multi-stage Dockerfiles (Next standalone, pnpm-pruned API), `docker-compose.prod.yml` (Postgres, Redis, MinIO, Caddy TLS + wildcard subdomains), `.env.production.example`, GitHub Actions CI (quality + seeded e2e job), DEPLOYMENT.md |

## How to run

```bash
pnpm setup   # env + deps + docker services + migrate + seed
pnpm dev     # web http://localhost:3000 · api http://localhost:4000/api
```

Demo accounts and every surface are listed in [README.md](../README.md).

## Decisions worth knowing

All recorded in [DECISIONS.md](DECISIONS.md). Highlights:

- **D-003** same-origin `/api` rewrite avoids CORS and keeps cookies working on
  `localhost` and `*.localhost`.
- **D-004** middleware rewrites `<slug>.localhost` → `/{locale}/s/{slug}`; the API never
  parses Host headers.
- **D-017** theme modules are client-only, so all theme composition lives in client
  components (`StoreChrome`, `StoreHomeSections`, `ProductCardGrid`); server pages only fetch.
- **D-019** live preview via an `x-store-preview` header applied by a cached config loader —
  nothing persists until Save.
- **D-020** production uses standalone Next + Caddy wildcard TLS; MinIO in prod, SeaweedFS
  locally, both behind the same S3 env contract.
- **D-021** dashboard store selection is resolved client-side (`useSearchParams`) because
  Next 15 layouts don't receive `searchParams`; the API re-validates membership on every call.

## Verification (acceptance checklist)

| # | Requirement | Result |
| --- | --- | --- |
| 1 | `pnpm setup` + `pnpm dev` start cleanly | ✅ setup scripted end-to-end (env → deps → compose → migrate → seed); dev runs web + api |
| 2 | Merchant adds a bilingual product, visible on `/ar` and `/en` | ✅ verified via API + rendered storefront pages (both locales) |
| 3 | Checkout → order in dashboard with status flow | ✅ COD checkout created an order; `pending → paid → processing → shipped → delivered` transitions enforced; PDF invoice downloaded; lookup by number+email works |
| 4 | 4 themes switch instantly | ✅ tokens switch per `?preview=1&theme=…`; Playwright asserts distinct computed `--st-bg` between Minimal/Luxury/saved theme |
| 5 | Suspended store stops serving | ✅ admin suspend → storefront shows “المتجر غير متاح”; reactivation restores content |
| 6 | `pnpm test` and `pnpm build` clean | ✅ both zero errors (build: all four packages) |

Additional verifications: ESLint and TypeScript strict pass across the workspace; every
dashboard and admin route renders 200 for its role (merchant hitting `/admin` is redirected);
customer account login returns order history; production compose file validates
(`docker compose config`); Playwright suite: **3/3 passed** (checkout → merchant order,
merchant login → dashboard overview/orders table, theme preview switching); **both Docker
images build**, and the API container was booted against local Postgres/Redis and served
`/api/health` and `/api/storefront/aura` successfully. The API-level smoke script re-ran
green on a freshly reseeded database.

## Known limitations

- Refresh-token rotation/revocation lists are not implemented (7-day refresh tokens).
- One active store per dashboard session (multi-membership switching is via `?store=`).
- Arabic shaping is not embedded in PDF invoices (English labels + latin digits); the
  storefront order view is fully localized.
- Payments are simulated (`mock` provider; COD real). Shipping is flat-fee methods.
- BullMQ workers run inside the API process; splitting a worker service is documented in
  DEPLOYMENT.md.
- `output: 'standalone'` is gated behind `NEXT_STANDALONE=1` because Windows dev machines
  without Developer Mode cannot create the symlinks Next needs (Docker sets it).

## Next steps

1. Real payment provider adapter (e.g. ZainCash/FIB/mock-Stripe) behind `PaymentProvider`.
2. Refresh-token rotation + session list.
3. Search upgrade to Postgres full-text/Meilisearch when catalogs grow.
4. Image transforms/CDN in front of object storage; nightly backups automation.
5. Split worker container; add per-store custom domains (CNAME) on top of wildcard tenants.
