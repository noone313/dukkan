# Dukkan — Final Report

## Summary

This iteration delivered two things on top of the existing platform:

1. **A minimal deployment footprint** — production now runs with **Node.js + PostgreSQL only**.
   Redis, BullMQ, SeaweedFS/MinIO, Mailpit and wildcard DNS are gone from the path.
2. **A complete storefront theme redesign** — the four generic themes were replaced by
   **Atelier, Meridian, Obsidian and Linen**: bespoke layouts, typography, motion and
   product-page compositions, each with its own merchandising personality.

No user-facing feature was removed.

---

## Part A — Minimal deployment

| Requirement | Implementation |
| --- | --- |
| Queues + cache without Redis | **pg-boss** (schema `pgboss`) handles emails, webhooks and order jobs with exponential-backoff retries; the cache is a process-local **LRU with TTL** behind the existing `CacheService` interface (per-store version counters keep invalidation O(1)). |
| Local file storage | `STORAGE_DRIVER=local` (default) writes to `UPLOADS_DIR` and serves files from `GET /api/files/stores/:store/:file` with immutable cache headers, MIME allowlist and filename validation. S3 remains selectable. |
| Path-based tenancy by default | Stores live at `/{locale}/s/<slug>`; subdomains are opt-in with `ENABLE_SUBDOMAINS=true`. Links, canonicals, sitemap and emails follow the active mode (`storeBaseUrl`, `storeCanonical`). |
| Optional email | With `SMTP_HOST` empty every email is logged to the console **and the `email_log` table** (status `logged`); failures are recorded and retried by pg-boss when SMTP is configured. |
| Single deployable | Root `Dockerfile` builds Next standalone + Nest API into **one image**; `scripts/start.mjs` runs both processes. Migrations run automatically on API startup (`runMigrations`, retried until Postgres is ready). |
| Production compose | `docker-compose.prod.yml` = `app` + `postgres` with named volumes `pgdata` and `uploads`. TLS is documented as an optional Caddy snippet, not bundled. |
| Local dev | `pnpm setup` and `pnpm dev` need PostgreSQL only. |
| Docs | Rewritten `docs/DEPLOYMENT.md` with Railway/Render, single-VPS Docker and plain Node recipes; minimal `.env.example` / `.env.production.example`. |

**Verification:** with only `app` + `postgres` conceptually required, the full flow was
exercised locally on the same code path: product creation → storefront (ar/en) → cart →
COD checkout → dashboard order + status transitions → invoice → customer account →
admin suspend/reactivate. Image upload stores on disk and is served back through
`/api/files/...`. Emails appeared in `email_log`; pg-boss jobs were created in Postgres.

---

## Part B — Theme redesign

### Design principles applied to all themes

- Restrained, formal palettes (no neon, no pure black/white), one controlled accent,
  WCAG AA text contrast auto-corrected from luminance.
- Different **structure**, not recoloring: distinct header patterns, hero compositions,
  product-card anatomy, grid rhythm, footer, radius language, typography and imagery.
- Display + text face pairing for Latin and Arabic (Cormorant/Inter, Manrope/IBM Plex Sans
  Arabic, Playfair/Amiri, Nunito/Alexandria…), fluid type scale, proper Arabic line-height,
  no letter-spacing on Arabic.
- Motion is CSS-first (transform/opacity): scroll reveals, marquees, cinematic zooms,
  hover image swaps, animated underlines, fly-to-cart, spring-like drawer, sticky condensing
  headers. `data-motion="reduced|off"` and `prefers-reduced-motion` disable non-essential
  motion.
- Logical CSS properties throughout; RTL mirrors correctly (drawer slides from the inline
  end, arrows flip, text alignment follows direction).

### The four themes

| Theme | Identity | Signature structure | Motion |
| --- | --- | --- | --- |
| **Atelier** | Warm ivory, forest green, bronze; Cormorant + Noto Naskh display | Split-nav centered wordmark, asymmetric editorial hero with overlapping text card, alternating-size grid, slim numbered categories, rich four-column footer | Slow 0.9s fades, gentle image cross-fades |
| **Meridian** | Paper white, deep navy, brass; Manrope + IBM Plex Sans Arabic | Two-tier header with search-forward bar, split hero with value-prop strip, spec-style cards with SKU/meta rows, trust badges, structured footer | Crisp 0.3–0.5s slides |
| **Obsidian** | Charcoal, champagne, warm grey; Playfair + Amiri | Floating minimal header that condenses on scroll, full-bleed cinematic hero with slow zoom, large-image cards with hover detail reveal, understated single-row footer | Cinematic 1.1s+ reveals, 28s hero zoom |
| **Linen** | Oat, sage, terracotta; Nunito + Alexandria | Collage hero with layered images, scrolling category rail, pill chips, soft rounded cards, marquee announcements, sticky mobile tab bar | Springy 0.65s pop-eases |

Every theme ships: announcement bar, header, hero, category rail, product card, product grid,
full **product page layout**, footer and (Linen) mobile navigation. Shared, theme-agnostic
utilities: cart drawer, quick view, predictive search, recently viewed, purchase panel,
delivery/returns block, reveals and sticky header.

### Merchant customization (Appearance)

- Choose among the four themes; each shows its palette and bilingual tagline.
- Primary + accent colors from curated palettes **and** a restricted picker; foreground
  colors are computed for contrast automatically.
- Font pairing limited to the theme’s approved list; corner style (sharp/soft/round);
  motion level (full/reduced/off); logo; hero image/copy; announcements; section order and
  per-section visibility.
- **Instant live preview** through validated `?preview=1&theme=…&color=…&accent=…&radius=…&motion=…&hidden=…`
  overrides (request headers, nothing persisted). Saving writes per-store settings to the DB.
- Adding a theme = one folder under `packages/ui/src/themes` + one registry entry.

### Seeded demos (review every theme immediately)

| Store | Theme | Story |
| --- | --- | --- |
| `aura` | Atelier | Perfume & skincare atelier (IQD) |
| `sahara` | Linen | Handmade natural homeware (USD) |
| `maison` | Obsidian | Leather goods & timepieces (USD) — new demo store |
| `noor` | Meridian | Independent bookshop — pending approval (shows the admin flow) |

All stores carry bilingual copy, curated bundled photography (`apps/web/public/demo`,
no third-party image calls at runtime) and full catalog/shipping/payment seeds.

### Shopper utilities added

Quick view with live variants, predictive search with thumbnails, cart drawer on every
header, recently-viewed rail, mobile sticky add-to-cart, delivery/returns block, animated
price/discount states, skeleton image loading, focus-visible rings and semantic landmarks.

---

## Verification

| Requirement | Result |
| --- | --- |
| Lint / typecheck / unit tests / production build | ✅ all green. Unit suites now include theme-registry, palette and WCAG contrast tests in `packages/ui`. |
| Playwright e2e | ✅ 11/11 locally **and against the production container**: checkout → merchant order, merchant login → dashboard orders, theme preview switching, plus a per-theme smoke matrix (4 themes × ar/en) asserting rendered theme, **zero console errors** and **no horizontal overflow** on 390px. |
| Full checkout with upload, only app+postgres | ✅ upload → `/api/files` → product → cart → COD checkout → dashboard → status flow; queue/email operate on Postgres only. |
| Production container boot (app + postgres) | ✅ root `Dockerfile` rebuilt and booted with only `app` + `postgres` on fresh volumes: both migrations auto-applied, `pgboss` schema created, `/api/health` 200, seeded storefront/dashboard served, the 11 e2e tests passed against it, upload → serve → product page verified, and emails/webhooks/order jobs completed in Postgres (5 emails logged). Two build fixes came out of this run: `.dockerignore` no longer hides the API `uploads` module, and `public/` is copied into the runtime image. |
| Theme screenshots | ✅ `docs/screenshots/` contains home, category, product, cart and checkout for each theme × ar/en × desktop/mobile (80 images) generated with zero console-error or overflow warnings. Meridian's hero fill-image height bug found during review was fixed and regenerated. |
| Docs | ✅ FINAL_REPORT (this file), DEPLOYMENT recipes, DECISIONS D-023…D-033, README refreshed. |

---

## Minimal requirements (recap)

- **Runtime:** Node.js 22+ (or the provided Docker image) and PostgreSQL 16+.
- **Optional:** SMTP credentials (otherwise console + DB logging), `STORAGE_DRIVER=s3`
  with S3 credentials, `ENABLE_SUBDOMAINS=true` + DNS (build-time baked).
- **Volumes:** database data and `UPLOADS_DIR` (Docker: `uploads` volume).

## Intentionally optional / out of scope

- TLS and reverse proxy (documented Caddy snippet instead of a bundled proxy).
- Redis, external object storage and hosted mail are supported but not required.
- Real payment gateways remain simulated (mock provider + COD) behind the existing adapter.
- Refresh-token rotation, Arabic-shaped PDF invoices, per-store custom domains and a
  separate worker container remain documented next steps.

## Next steps

1. Real payment provider (ZainCash/FIB/Stripe-style) behind `PaymentProvider`.
2. Session list + refresh-token rotation.
3. Image CDN/transform in front of uploads; automated backups.
4. Split job workers when email/webhook volume grows.
5. Optional analytics dashboard consuming the stores’ visit counters.
