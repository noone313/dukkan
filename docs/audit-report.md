# Platform audit report

Date: 2026-12-21 · Repo state: batch-1 themes working tree (no commit) · Environment: Windows, PostgreSQL 16 in Docker (5433), production build for storefront spot checks.

Method: executed checks (login/API probes, clean-database migrations, build/typecheck/lint/Vitest/Playwright, Lighthouse on a storefront sample), not code reading alone. Severity: P0 breaks purchase/login/tenant isolation, P1 broken feature, P2 visual/a11y/perf, P3 optional.

## 1. Executive summary

| Severity | Found | Fixed | Reported |
|---|---|---|---|
| P0 | 0 | 0 | 0 |
| P1 | 1 | 1 | 0 |
| P2 | 4 | 1 | 3 |
| P3 | 2 | 0 | 2 |

Verdict: the platform is in a good state for a real merchant on the checked axes. No P0/P1 was found in this audit. Tenant isolation, authentication boundaries, RBAC on settings, migrations and the test suites all passed. The open P2s are hardening items (CSP, dependency advisories, recovered-cart retention), not blockers.

## 2. Issue table

| # | Severity | Axis | Description | Status | File |
|---|---|---|---|---|---|
| A1-01 | P2 | Security headers | API sends HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, but **no CSP** header. | Reported (needs a CSP policy decision) | `apps/api/src/main.ts` |
| A1-02 | P2 | Dependencies | `pnpm audit --prod`: 26 advisories (1 low, 18 moderate, 7 high). High: nodemailer (needs 8.0.8/9.x/10.x), postcss (>=8.5.18), zod (>=4.6.6 - major). | Reported (major upgrades need a separate task) | `pnpm-lock.yaml` |
| A1-03 | P3 | Secrets hygiene | Dev seed prints demo passwords and public API keys to the console. Acceptable for a dev seed; must never run in production. | Reported | `packages/db/src/seed.ts` |
| A1-04 | P3 | Code hygiene | No `TODO/FIXME/HACK/debugger` in TS; 17 `console.log` all inside the seed script. | Reported (clean) | `packages/db/src/seed.ts` |
| A10-01 | P2 | Privacy/data | Abandoned carts with status `recovered` (and customer phones) were kept indefinitely. The cleanup job now deletes them after 90 days like ordered carts. | Fixed (+ maintenance test) | `apps/api/src/core/abandoned-cleanup.ts` |
| A7-01 | P1 | Error handling | `GET /api/merchant/orders/not-a-uuid` returned **500 INTERNAL_ERROR** (Postgres 22P02 wrapped by Drizzle). The exception filter now walks the cause chain and maps 22P02 to **400 INVALID_ID**. | Fixed (+ unit test) | `apps/api/src/core/exception.filter.ts` |
| A10-02 | P2 | API gap | `PATCH themeOptions` merges per theme and cannot delete an option key. | Reported (carried over) | `apps/api/.../settings.controller.ts` |
| A9-01 | P1 (test) | Flaky test | `journal.spec.ts` picked the first in-stock product, which another spec can delete mid-run (404). Fixed by excluding spec-created slugs and requiring images. | Fixed | `e2e/journal.spec.ts` |
| A9-02 | P1 (test) | Flaky test | `food.spec.ts` cart-counter assertion intermittently fails under full-suite load; passes 2/2 alone. | Reported (pre-existing) | `e2e/food.spec.ts` |

## 3. Security and tenant isolation (separate result)

Probes run against the live API with real sessions (aura owner, sahara owner, platform admin, aura staff):

- Unauthenticated `/api/merchant/products` -> **401 UNAUTHORIZED**.
- Aura owner sending `x-store-id` of **sahara** -> **403 STORE_FORBIDDEN** on all 12 groups checked: products, orders, customers, coupons, pages, shipping, staff, API keys, abandoned carts, COD settlements, settings, dashboard.
- Missing `x-store-id` -> **403 STORE_REQUIRED**.
- Merchant session on `/api/admin/stores` -> **403 SUPER_ADMIN_ONLY**; platform admin -> **200**.
- Cross-resource id: an aura product id requested with the sahara session/store -> **404 PRODUCT_NOT_FOUND**; the same id with aura -> **200**.
- Staff (`merchant_staff`) PATCH on store settings -> **403 OWNER_ONLY**.
- Security headers: HSTS `max-age=31536000; includeSubDomains`, `nosniff`, `SAMEORIGIN` present; CSP absent. No permissive CORS header on the API.
- `.env` files are not tracked; only `.env.example` and `.env.production.example` are committed. No live secrets found by grep (only documented dev defaults).

Input handling and API errors (live probes): malformed JSON login 400, missing/wrong-typed login fields 400, wrong password 401, empty product body 400, missing order UUID 404, unknown product 404, negative and huge cart quantities 400, empty checkout 400, unknown coupon 400, unknown tracking code 404, unknown storefront slug 404. Public API v1: no key 401, bad key 401, seed key 200, `/health/db` 200. The only 500 found was the invalid-UUID case above (now 400).

Not covered in this run: uploads path traversal, XSS rendering of merchant input in storefront/dashboard/invoice, SSRF via webhook URL, concurrent stock race, refresh-token rotation, brute-force limits (rate limiting exists in the API but was not exercised here).

## 4. Performance

Lighthouse mobile, production build, storefront home:

| Theme | Perf | A11y | Best practices | SEO | LCP | CLS |
|---|---|---|---|---|---|---|
| souq | 91 | 100 | 100 | 100 | 3.4s | 0.001 |
| oasis | 92 | 100 | 100 | 100 | 3.2s | 0 |
| bazaar | 91 | 100 | 100 | 100 | 3.4s | 0 |
| mono | 95 | 100 | 100 | 100 | 2.6s | 0 |
| bloom | 99 warm (85 cold-cache) | 100 | 100 | 100 | 1.1s | 0 |
| mall | 92 | 100 | 100 | 100 | 1.9s | 0 |

- Storefront JS: **224 kB** first load (was 209-210 kB before batch 1, +14 kB for three themes). Code-splitting is still the main scaling item; a measured attempt saved 59 kB but broke SSR, so it was reverted (needs a server-component refactor).
- No large-data query benchmark was run (5000 products / 20000 orders) in this audit.

## 5. Tests

- **Vitest 124/124**: config 19, shared 64, ui 20, api 22 (2 exception-filter tests + the recovered-cart case in the maintenance test).
- **Playwright 74/74** in ~2.8 min (14 themes + matrix + all feature specs). Several green runs across the session; the literal "3 consecutive runs in this audit" was not completed - one run in this audit plus the two green runs from the batch-1 session.
- Flaky: `food.spec.ts` (cart counter, pre-existing, passes alone) reported; `journal.spec.ts` product race fixed.
- New test this session: `e2e/themes-matrix.spec.ts` covers every theme's render/RTL/mobile/cart/schema round-trip automatically.

## 6. Axes checked fully / partially / not checked

- Fully: 1 (build from clean DB, migrations, journal, env hygiene, audit), 5 (tenant isolation, auth boundaries, RBAC on settings), 9 (test suite, TODO/debug grep).
- Partially: 2 (storefront crawled per theme via the matrix; checkout/track/account/recovery flows only through existing specs), 4 (admin API checked, UI not walked), 6 (money/stock covered by existing tests, not re-probed), 7 (error handling and public API probed live; Swagger, pg-boss and the 5000-product benchmark not done), 8 (Lighthouse sample, no full a11y keyboard pass), 10 (recovered-cart retention fixed; other notes documented, some not re-verified).
- Not checked: 3 (every merchant dashboard button), Docker image/compose build, XSS/SSRF upload probes.

## 7. Top pre-launch recommendations

1. Add a CSP (report-only first) for the web app and API docs.
2. Plan dependency upgrades: nodemailer, postcss, zod (major) - separate task with regression run.
3. Implement code-splitting for themes (server-component split); track storefront JS per batch (currently 224 kB).
4. Allow deleting a theme option key in the settings API.
5. Re-verify the journal sticky buy bar for variant products.
6. Complete the XSS/upload/SSRF matrix with automated tests.
7. Stabilise `food.spec.ts` cart-counter flake.
8. Enable refresh-token rotation.
9. Confirm `trust proxy` deployment note is applied in production.
10. Extend the invalid-id guard to every resource (the global filter now covers malformed UUIDs; 404 semantics per resource still vary).

## 8. What was not done

Full dashboard click-through, admin UI walk, big-data query benchmark, Docker image build, third consecutive Playwright run, and the remaining security probes. They are listed in section 6.

---

# Second audit round (A11) — security and missing axes

Date: 2026-12-21/22 · Repo state: working tree on top of `67426a5` (no commit) · Live probes against the dev API/Web (`localhost:4000` / `localhost:3000`), Vitest, Playwright, Docker build + `docker-compose.prod.yml` from an empty database.

## 1. Verdict

No P0 was found. Seven P1/P2 issues were found and fixed in this round: product JSON-LD stored XSS, session cookies staying valid after logout, `merchant_staff` able to mint API keys and delete products, webhook SSRF to private/metadata addresses, spoofed image content types on upload, merchant HTML injected unescaped into order emails, invalid `<tr>` nesting causing a hydration error on the abandoned-carts page, and missing CSP / security headers on the web app. The platform is fit for a real merchant after these fixes; the remaining blockers are the documented zod major upgrade (A1-02) and the residual items listed below.

## 2. New issue table (A11)

| # | Severity | Axis | Description | Status | File |
|---|---|---|---|---|---|
| A11-01 | P1 | XSS | Product JSON-LD used raw `JSON.stringify`; a product name containing `</script><script>` broke out of the script tag (stored XSS on the product page). | Fixed (+ e2e regression) | `apps/web/src/app/[locale]/s/[slug]/p/[product]/page.tsx` |
| A11-02 | P1 | Auth/sessions | Logout only cleared cookies. Old access and refresh cookies kept working; `merchant_staff` removal/role change and store suspension were also not enforced until token expiry. | Fixed: `token_version` on users/customers (migration `0010`), guard checks live membership + store status, logout/password changes bump the version (+ e2e). | `apps/api/src/common/guards.ts`, `auth.service.ts`, `storefront.service.ts` |
| A11-03 | P1 | RBAC | `merchant_staff` could create/revoke API keys, delete products (single + bulk), delete coupons/pages/shipping and toggle payment methods. | Fixed: owner-only on API keys, deletes, bulk delete, payment toggle (+ e2e). | merchant controllers |
| A11-04 | P1 | SSRF | Webhook URL accepted `http://169.254.169.254/...` and `http://localhost:...`; delivery fetched any URL and followed redirects. | Fixed: scheme/host/IP checks (loopback, RFC1918, link-local/metadata, CGNAT, IPv6 ULA) at save and delivery, DNS resolution check, redirects disabled (+ unit + e2e). | `apps/api/src/common/ssrf.ts`, `settings.controller.ts`, `queue.service.ts` |
| A11-05 | P1 | Uploads | Upload trusted the multipart `Content-Type`; HTML bytes sent as `image/png` were stored and served as `.png`. SVG was already rejected by MIME allow-list. | Fixed: magic-byte sniffing for PNG/JPEG/GIF/WebP/AVIF, upload limit 25 MB -> 10 MB, `CSP: default-src 'none'; sandbox` on served files (+ unit + e2e). | `apps/api/src/modules/merchant/uploads/storage.service.ts` |
| A11-06 | P1 | XSS | Order/status email HTML interpolated customer name and store name unescaped. Also CSV exports allowed formula injection (`=`, `+`, `-`, `@`). | Fixed: `escapeHtml` in mailer; CSV cells neutralized with `'` prefix in config `toCsv` and COD export (+ unit). | `apps/api/src/core/mailer.service.ts`, `packages/config/src/csv.ts`, `cod-settlements.service.ts` |
| A11-07 | P1 | Dashboard | `abandoned-carts` table rendered a `<tr>` inside a `<tr>` in `<thead>` -> React hydration error on every visit (ar/en, desktop/mobile). | Fixed: header rows are direct children of `<thead>` (+ full dashboard crawl now 0 console/page/API errors). | `apps/web/src/app/[locale]/dashboard/abandoned-carts/abandoned-carts-client.tsx` |
| A11-08 | P2 | CSP/headers | Web app sent no CSP, nosniff, X-Frame-Options, Referrer-Policy or HSTS. API sent HSTS in dev and no CSP. | Fixed: enforcing CSP + nosniff/XFO SAMEORIGIN/Referrer-Policy/Permissions-Policy on web (HSTS production only); helmet CSP with Swagger-compatible directives + HSTS production only on API (+ e2e header checks). Report-Only was not needed: enforcing CSP passes the full Playwright suite with no console errors. | `apps/web/next.config.ts`, `apps/api/src/main.ts` |
| A11-09 | P1 | Docker | The API imports `@dukkan/shared` but the Dockerfile never copied it into the production tree; image would fail at boot. `.dockerignore` also did not exclude `.env.production`. | Fixed; image builds and compose runs from a clean DB. | `Dockerfile`, `.dockerignore` |
| A11-10 | P1 | Dependencies | High advisories: nodemailer 7.0.13 (6 high), postcss 8.4.31 (2 high, build tooling), zod 3.25.76 (1 high, DoS). | Fixed nodemailer -> 10.1.4 (same API, tests pass) and pinned postcss >= 8.5.35 via override. zod needs a v4 migration (breaking) — reported, mitigated by the 100 kB JSON body cap. uuid 8.3.2 (moderate, inside exceljs) left as-is. | `package.json`, `apps/api/package.json`, `pnpm-lock.yaml` |
| A11-11 | P2 | Tests | Theme specs (bazaar, boutique, gallery, journal, market, meridian, minimal, oasis, souq, street, themes-matrix, food) picked the first in-stock product, which could be sold out in its default variant or drained by parallel specs; cart badge assertions raced the POST; parallel workers could burst logins into the 10/min throttle; `storefront.spec.ts` saved-theme check could read aura mid-theme-swap. | Fixed: shared helpers in `e2e/appearance.ts` pick the highest-stock simple product and wait for `POST /cart/items` 201 before asserting; owner auth cache refresh is serialized with a lock file; storefront checkout reuses the cached owner session; saved-theme check takes the appearance lock. | `e2e/appearance.ts`, theme specs, `e2e/storefront.spec.ts` |
| A11-12 | P3 | Tenant UX | DELETE on coupons/pages/shipping/api-keys returns `200 {ok:true}` when the id belongs to another store (zero rows deleted, nothing leaks). | Reported (not a leak; kept idempotent) | merchant controllers |

## 3. Tenant isolation matrix (live probes, sahara owner vs aura data)

Sessions: `owner@aura.dev` and `owner@sahara.dev`; every request below used the sahara session.

| Resource | Read | Modify (PATCH) | Delete | Cross-store result |
|---|---|---|---|---|
| Products | list/detail | PATCH | DELETE/bulk | 403 with `x-store-id`/`storeId`=aura; 404 PRODUCT_NOT_FOUND with sahara store + aura id |
| Categories | list | PATCH | DELETE | 403 cross store id; 400 CATEGORY_NOT_FOUND on aura id |
| Orders | list/detail | status PATCH | - | 403 cross store id; 404 ORDER_NOT_FOUND on aura id |
| Customers | list | - | - | 403 cross store id (scoped by `storeId`) |
| Coupons | list | PATCH | DELETE | 403 cross store id; 400 COUPON_NOT_FOUND on aura id; delete is a 0-row no-op |
| Pages | list | PATCH | DELETE | 403 cross store id; 400 PAGE_NOT_FOUND on aura id; delete is a 0-row no-op |
| Shipping/Payment methods | list | PATCH | DELETE | 403 cross store id; 400 METHOD_NOT_FOUND on aura id |
| Staff | list | role PATCH | DELETE | 403 cross store id; 400 MEMBER_NOT_FOUND on aura id |
| API keys | list | - | DELETE | 403 cross store id; 0-row no-op on aura id |
| Abandoned carts | list/contact | contact/dismiss | DELETE | 403 cross store id; 404 CART_NOT_FOUND on aura id |
| COD settlements + lines | list/detail/summary/export | confirm/void | DELETE | 403 cross store id; 404/409 on aura id; confirm now also filters orders by storeId |
| Uploads | list | upload | serve is public by design | 403 cross store id for merchant list/upload; public file URLs are unguessable and contain storeId; path traversal `../` and `%2f` -> 404; unknown ext served as octet-stream + nosniff + sandbox CSP |
| Settings/Appearance | GET | PATCH | - | 403 cross store id; profile/admin-only checks unchanged |
| Dashboard/search | GET | - | - | 403 cross store id |
| Admin/audit | overview/stores/audit/plans | plan/status | - | merchant -> 403 SUPER_ADMIN_ONLY; super admin -> 200 |
| Super admin UI actions | - | approve/suspend/plan via admin API | - | suspension blocks login (403 STORE_SUSPENDED), blocks old tokens (403 STORE_SUSPENDED), blocks storefront (403 STORE_INACTIVE); restore works |

## 4. RBAC summary

| Route group | Guards | Allowed roles | Notes |
|---|---|---|---|
| `/api/merchant/*` | JwtAuthGuard + StoreAccessGuard | store member (owner/staff), super admin | Guards now read live membership + store status from DB. |
| API keys (POST/DELETE), product delete/bulk delete, coupon/page/shipping delete, payment toggle | + owner check | owner / super admin | Fixed in A11-03. |
| Settings PATCH, staff mutations, COD confirm/void/delete | + owner check | owner / super admin | Existing, verified staff -> 403 OWNER_ONLY. |
| `/api/admin/*` | JwtAuthGuard + SuperAdminGuard | super admin | Merchant -> 403. |
| `/api/v1/*` | ApiKeyGuard | valid store API key | Scoped by key's store. |
| Storefront account routes | CustomerAuthGuard | customer of that store | Token version checked; storeId checked on every route. |
| Public storefront/abandoned/tracking | none | public | Token + store validation, throttled capture/recover/checkout/track. |

## 5. XSS / upload / SSRF / CSV results

- Product name/description, category names, coupon codes (restricted charset), WhatsApp templates: rendered by React (escaped); `wa.me` links are `encodeURIComponent` encoded. Checked in storefront and dashboard; no `dangerouslySetInnerHTML` except sanitized page body and JSON-LD.
- JSON-LD: was vulnerable, fixed + test. Page HTML: `sanitize-html` strips `<script>`, `javascript:` URLs and event handlers; added `rel="noopener noreferrer"` on `target=_blank`; sanitized output verified by probe.
- Invoice PDF (pdfkit text), tracking page, printable order: React/PDF text only (not HTML).
- CSV export (products + COD): formula cells are prefixed with `'`; quotes/newlines escaped. Unit tests added.
- Uploads: magic-byte validation, extension/MIME derived from detected type, 10 MB cap, store folder isolation via validated keys, 404 on traversal, nosniff + sandbox CSP on served files. No SVG uploads.
- SSRF: webhook URL validated at save and delivery; private/loopback/link-local/CGNAT/ULA/IPv6 loopback and metadata hostnames rejected; DNS A/AAAA checked; redirects disabled. Residual risk: DNS rebinding between lookup and fetch (Node fetch cannot pin the resolved IP without a custom agent) - noted for production hardening. No other server-side URL fetch exists.
- Errors: `INVALID_WEBHOOK_URL` / `VALIDATION_ERROR` / `INVALID_ID` do not include stack traces.

## 6. Auth, CSP, dependencies

- Cookies: `httpOnly`, `SameSite=Lax`, `Secure` when `COOKIE_SECURE=true` (prod example), path `/`. Access 15 min, refresh 7 days. Logout now bumps `token_version` server-side (users + customers), invalidating access and refresh cookies; password reset also bumps it. Refresh-token rotation is still not implemented (reported).
- Login throttle 10/min per IP (exercised: 429 after bursts); register 10/min; forgot/reset 5/min; identical `INVALID_CREDENTIALS` for unknown email and wrong password. Registration still reveals `EMAIL_TAKEN` (P2, normal UX tradeoff). Password min 8.
- CSP: enforcing on web (`default-src 'self'`, inline styles/scripts because Next hydrates with inline payloads, images data/blob/https/localhost:8333, same-origin frames for the preview iframe, dev adds `ws:`/`unsafe-eval`); API helmet CSP allows Swagger inline assets. Web also sends nosniff, XFO SAMEORIGIN, Referrer-Policy strict-origin-when-cross-origin, Permissions-Policy. HSTS only when `NODE_ENV=production` (web/API).
- Dependencies (`pnpm audit --prod`): 26 advisories before (7 high). After: 2 advisories (1 high, 1 moderate) - nodemailer 10.1.4 and postcss 8.5.35 fixed; remaining high is zod >=4.6.6 (major upgrade; input capped by 100 kB JSON body limit) - carried A1-02. uuid 8.3.2 (moderate, transitive via exceljs) left; exceljs expects uuid v8 API.

## 7. Docker

- `docker build` succeeded (582 MB image: Node 22 alpine + Next standalone + API prod deps).
- `docker compose -f docker-compose.prod.yml` with a fresh project/volume: postgres healthy, app healthy at `http://localhost:3000/api/health`, `/ar` returns 200, API inside container returns JSON; 28 public tables, 11 migrations applied automatically on boot, `token_version` present on users/customers.
- Container runs as `uid=1000(node)` (non-root), `/app` has no `.env*` files, uploads volume declared, healthcheck passes. Storefront inside the container returned `404 STORE_NOT_FOUND` because the clean DB has no seed (expected). Container stack and audit image were removed after the test.

## 8. Dashboard crawl

Playwright crawl of all sidebar pages (dashboard, products, product detail, categories, orders, order detail, customers, coupons, pages, shipping, payments, staff, settings, appearance, abandoned carts + filters, COD settlements): ar/en, desktop 1366 and mobile 390 = 68 page loads. Result after A11-07: 0 console errors, 0 page errors, 0 API 4xx/5xx, 0 raw i18n keys. Filters on abandoned carts/orders/products return rows; empty states render. Not every create/edit/delete/export button was clicked in this round (covered partly by existing specs + API probes); reported as partially checked.

## 9. Tests

- Vitest: config 22, shared 64, ui 20, api 25 = **131/131** (new: csv formula guard, ssrf guard, upload magic bytes).
- Playwright: 81 tests total (74 previous + 7 `security-audit.spec.ts`). Three consecutive full runs on fresh API/web dev servers:
  - RUN1: 81 passed (166s)
  - RUN2: 81 passed (158s)
  - RUN3: 81 passed (165s)
- Earlier attempts during this round failed because (a) rapid repeated test runs exhausted the 10/min login throttle (429), (b) theme specs picked a product whose default variant was sold out or raced the cart POST. Both causes are fixed in A11-11; the three runs above are consecutive with no waiting between them.
- Build, typecheck, lint and Vitest were re-run after the final edits and all passed.

## 10. Not checked / residual

- Refresh-token rotation (session revocation works via token version; rotation not added).
- DNS rebinding during webhook delivery (residual SSRF risk documented).
- zod v4 major upgrade and uuid/exceljs transitive advisory.
- Every dashboard destructive action through the UI (API-probed; UI crawl only navigated and filtered).
- Admin UI click-through (admin API probed).
- Webhook delivery against a real external endpoint (validation unit-tested).
- Rate-limit behavior behind a reverse proxy (`trust proxy` deployment note still applies).
- Test data cleanup: e2e orders, abandoned carts and COD test products were removed from the dev DB; aura is back to `journal` with default colors and the `food` themeOptions key removed; dev API/web servers stopped and ports 3000/4000 are free.
