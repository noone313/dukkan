# Dukkan — Final Report

## Summary

This iteration delivered two things on top of the existing platform:

1. **A minimal deployment footprint** — production now runs with **Node.js + PostgreSQL only**.
   Redis, BullMQ, SeaweedFS/MinIO, Mailpit and wildcard DNS are gone from the path.
2. **A template system instead of themes** — the storefront now ships four genuinely
   different site designs: **Meridian** (kept as the reference), **Gallery**, **Market** and
   **Journal**. Each has its own navigation pattern, homepage composition, listing logic,
   product-page structure, cart/checkout pattern, typography, palette and motion — not a
   recolour of the same page. Design briefs live in `docs/templates/`.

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

## Part B — Template system

### What changed conceptually

A "theme" can be four colours and a font swap; a **template** is a different website. The UI
now says «قالب» (Template). The engine, registry and persistence column keep the internal
name `theme` (no migration), but the contract grew optional `Home` and `Listing` components so
a template can replace whole page experiences, and the web app renders template-specific
**cart page** and **checkout layout** variants on top of shared business logic. Merchant
customisation (palette, fonts, hero copy, section order/visibility, motion) still applies to
every template.

### Shared design principles

- Muted, formal palettes only (no pure black/white, no neon, no rainbow gradients); WCAG AA
  contrast enforced by unit tests and computed foregrounds.
- Logical CSS properties throughout; rails, drawers, sliders and arrows mirror in RTL.
- Motion is CSS-first (transform/opacity only); `prefers-reduced-motion` and the merchant's
  Reduced/Off setting remove non-essential movement.
- Typography pairs a Latin display/body face with an Arabic face per template; no letter
  spacing on Arabic; bundled demo photography only (no third-party calls at runtime).

### The four templates

| Template | Navigation | Homepage composition | Listing | Product page | Cart / checkout | Type & palette | Motion |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Meridian** (kept) | Utility strip, search-forward two-tier bar, category row | Split hero + value strip, departments, featured/new grids | 4-up spec cards with SKU/stock meta | Split gallery + purchase panel + details + related | Split cart page · single checkout | Manrope + IBM Plex Sans Arabic · paper/navy/brass | Crisp 0.3–0.5 s slides |
| **Gallery** | **Fixed left vertical rail** (right in RTL) with overlay menu/search; **mobile bottom tabs** | Full-viewport cinematic hero, scroll-snap showcase rail, alternating collection chapters, asymmetric lookbook mosaic | 2–3 column oversized imagery, hover second image, **slide-out filter panel with counts** | **Vertical image stack + sticky details panel + lightbox zoom** | **Slide-over-style cart page** · calm single-page checkout | Cormorant + Noto Naskh · stone/greige/charcoal/clay | Slow cinematic reveals, hero zoom, image scale |
| **Market** | **Utility strip + large search-first bar + persistent category sidebar/tree** (chips on mobile) | Sidebar shell, product-led hero carousel, promo tiles, deal rail, best-seller tabs, brand strip, recently viewed | **Compact data-rich cards**, grid/list toggle, sticky filter panel with **facet counts**, sort bar | Split gallery + **sticky buy box**, **tabbed Overview/Specifications/Shipping/Reviews**, comparison strip | **Editable data-table cart page** · **four-step stepper checkout** with sticky summary | Manrope + IBM Plex Sans Arabic · graphite/teal/muted amber | Crisp functional slides, tab underlines, no parallax |
| **Journal** | Minimal centered logo, **full-screen overlay menu** with large type, search inside overlay | **Typographic cover**, story chapters, pull-quote, magazine-style picks, newsletter block | **Single-column feature + staggered 2-up rows** with editorial intro | **Long editorial scroll**, details/usage/shipping, **FAQ accordion**, **floating buy bar**, reading progress | **Full-height side-sheet cart** · **accordion checkout** | Playfair + Readex Pro/Noto Naskh · warm paper/ink/oxblood | Text reveals, scroll progress, soft fades |

Each template ships announcement bar, header/rail, hero, categories, cards, grid, full product
page and footer. Shared shopper utilities are reused in the template's own style: predictive
search, quick view, recently viewed, cart drawer, sticky mobile add-to-cart, delivery/returns
and checkout progress.

### Merchant customisation (Appearance studio)

- Pick one of the four templates (cards show palette + bilingual tagline).
- Primary/accent colours from curated palettes or a restricted picker; foreground contrast
  computed automatically. Approved font pairings per template; corner style; motion level;
  logo; hero image/copy; announcements; section order and per-section visibility.
- **Instant live preview** with validated `?preview=1&theme=…&color=…&accent=…&radius=…&motion=…&hidden=…`
  overrides (headers only, nothing persisted); Save writes per-store settings. New homes
  honour section order and hidden sections.
- Adding a template = one folder under `packages/ui/src/themes` + one registry entry.

### Seeded demos

| Store | Template | Story |
| --- | --- | --- |
| `sahara` | Gallery | Handmade natural homeware (USD) |
| `watt` | Market | Electronics & tools, new demo store (USD) |
| `aura` | Journal | Perfume & skincare house (IQD) |
| `maison` | Meridian | Leather goods & timepieces (USD) |
| `noor` | Journal | Independent bookshop — pending approval (admin flow) |

Demo photography is bundled under `apps/web/public/demo` (now including electronics and tools
sets); every store carries bilingual copy and full catalog/shipping/payment seeds.

### Self-review loop

The 80-shot matrix was reviewed template by template. The loop produced real fixes (recorded
in D-038): client-side listing dispatch, category/product image mapping, hero art following
the active deal, facet counts, mobile overflow and card wrapping, and Gallery's sticky buy bar
sitting above its mobile tab bar.

---

## Verification

| Requirement | Result |
| --- | --- |
| Lint / typecheck / unit tests / production build | ✅ `pnpm lint`, `pnpm typecheck`, `pnpm test` green (5 unit suites incl. template-registry, structure and WCAG contrast tests); the Docker build runs `next build` with lint/type-check and the Nest build inside the image. |
| Playwright e2e (updated for templates) | ✅ **12/12 locally and 12/12 against the production container**: Journal accordion checkout → merchant order, **Market four-step stepper checkout**, merchant dashboard orders, template preview switching, and a per-template smoke matrix (4 templates × ar/en at 390px) asserting the rendered `data-theme`, zero console errors and no horizontal overflow. |
| Full checkout with image upload, only app+postgres | ✅ On the container: upload 201 → `/api/files/...` served with `public, max-age=31536000, immutable` → product created → its storefront page 200 with the uploaded image → cleanup. Cart/COD checkout exercised by e2e; emails logged (12 rows) and pg-boss jobs completed (orders 10, emails 2, webhooks 1). |
| Production container boot (app + postgres) | ✅ Root `Dockerfile` built once more with the final templates and booted with only `app` + `postgres` on fresh volumes: **3 migrations auto-applied** (including the new template default), `pgboss` schema created, `/api/health` 200, `/demo` assets served, seeded storefronts/dashboard available; rebuilds after fixes were verified the same way. |
| Performance (Lighthouse mobile, production container) | ✅ **Market home 94**, **Market product 96** (initial run 76/7.5 s LCP; fixed by removing Next font preload headers — 600 KiB → 355 KiB — and painting priority hero images immediately). `prefers-reduced-motion` respected; animations are transform/opacity only. |
| Template screenshots | ✅ `docs/screenshots/` holds the final 80-image matrix (home, category, product, cart, checkout × 4 templates × ar/en × desktop/mobile) plus the Appearance studio capture; generated with **zero console-error or overflow warnings** after two review iterations. |
| Docs | ✅ FINAL_REPORT (this file), `docs/templates/{gallery,market,journal}.md` briefs, DECISIONS D-034…D-040, README and screenshot-script updates. |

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
