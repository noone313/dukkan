# Deployment Guide — Dukkan

Production needs **Node.js + PostgreSQL only**. Jobs run on Postgres (pg-boss), the cache is
in-process, uploads live on local disk (served by the API), and email is optional.

## Environment

Copy [.env.production.example](../.env.production.example) and fill it in:

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | yes | `openssl rand -hex 48` |
| `WEB_URL` | yes | Public URL of the app (used in emails/canonical links) |
| `COOKIE_SECURE` / `COOKIE_DOMAIN` | yes | `true` + your domain behind TLS |
| `ENABLE_SUBDOMAINS` | no | `false` (default) → `/ar/s/<slug>`; `true` → `<slug>.domain` (baked into the web build) |
| `UPLOADS_DIR` | no | Defaults to `./uploads` (Docker: `/app/uploads`) |
| `STORAGE_DRIVER` | no | `local` (default) or `s3` (+ `S3_*`) |
| `SMTP_HOST` … | no | Leave empty to log emails to console + `email_log` table |
| `AUTO_MIGRATE` | no | `true` by default — migrations run on API startup |

Migrations are applied automatically on boot, so a fresh database just works.

---

## Recipe A — Railway / Render (managed Postgres)

1. Create a PostgreSQL instance and note its `DATABASE_URL`.
2. Create a **Dockerfile** service from the repo (the root `Dockerfile` builds web + API into
   one image). Set the env vars above, `PORT=3000`.
3. Persist uploads: mount a volume at `/app/uploads` (Railway: add a volume; Render: disk).
   Without a disk, uploads reset on redeploy — acceptable for demos.
4. Deploy. Health check path: `/api/health`. The first boot migrates the schema.
5. `ENABLE_SUBDOMAINS=false` is recommended here; store links use `/ar/s/<slug>`.

Any Node runtime works the same: `NEXT_STANDALONE=1 pnpm build` then `node scripts/start.mjs`
(the script starts the API and the web server and forwards signals).

## Recipe B — Single VPS with Docker

```bash
git clone <repo> dukkan && cd dukkan
cp .env.production.example .env.production   # fill it
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
```

That starts exactly two containers: `app` and `postgres` (volumes `pgdata`, `uploads`).
The app listens on `:3000`.

Put any TLS proxy in front. Caddy example (Caddyfile, then `caddy run`):

```
shop.example.com {
    reverse_proxy 127.0.0.1:3000
}
```

Optional wildcard tenants (only when `ENABLE_SUBDOMAINS=true` was set **at build time** and
DNS `*.example.com` exists):

```
shop.example.com, *.shop.example.com {
    reverse_proxy 127.0.0.1:3000
}
```

## Recipe C — Any Node.js host (no Docker)

1. Install Node 22+, PostgreSQL 16+.
2. `pnpm install --frozen-lockfile && NEXT_STANDALONE=1 pnpm build`
3. Set the env vars, then `node scripts/start.mjs` (or run under systemd/PM2).
4. Serve `:3000` with nginx/Caddy; enable gzip/brotli and long caching for `/_next/static`.

Example systemd unit:

```ini
[Service]
WorkingDirectory=/srv/dukkan
EnvironmentFile=/srv/dukkan/.env.production
ExecStart=/usr/bin/node scripts/start.mjs
Restart=always
```

---

## Operations

- **Backups**: `pg_dump` nightly; copy `UPLOADS_DIR` (or the S3 bucket).
- **Scaling**: the web and API are stateless; the in-memory cache and pg-boss workers mean
  each instance owns its own cache and shares the job queue through Postgres. Horizontally
  scaling is safe; keep one API process unless you want concurrent job workers.
- **Health**: `GET /api/health` (also proxied through the web app).
- **Rate limiting / reverse proxy**: the API uses a global Throttler (300 requests/min per key) and route-level limits. It does not
  currently set Express `trust proxy`, so behind a reverse proxy all requests appear to come from the proxy and per-client limits
  may collapse into one shared bucket. Before relying on per-client limits, enable trust proxy for the verified hop count (for example
  `app.set('trust proxy', 1)` behind exactly one trusted proxy) and make sure the proxy forwards the real client IP in
  `X-Forwarded-For`; do not trust client-supplied headers directly. The throttle key is the client IP, not the phone or store; store
  isolation is still enforced by the `x-store-id`/session authorization. Validate with two separate clients and the public capture,
  recovery, and contact routes.
- **Toggling subdomains**: `ENABLE_SUBDOMAINS` is inlined into the Next middleware at build
  time — rebuild the image, update DNS, and set the same value for the API (email links).
- **Email**: with SMTP unset, every email is written to the console and the `email_log`
  table (status `logged`) — useful for staging and single-host demos.
