# syntax=docker/dockerfile:1
# Single deployable image: Next.js web + NestJS API in one container.
# Build context: repository root.
FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS build
COPY . .
RUN pnpm install --frozen-lockfile
ARG ENABLE_SUBDOMAINS=false
ENV ENABLE_SUBDOMAINS=${ENABLE_SUBDOMAINS}
ENV NEXT_STANDALONE=1
RUN pnpm --filter "@dukkan/web..." build
RUN pnpm --filter "@dukkan/api..." build

# Production dependency tree for the API (no dev deps, no web deps).
FROM base AS api-prod
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/api/package.json apps/api/
COPY packages/config/package.json packages/config/
COPY packages/db/package.json packages/db/
COPY packages/shared/package.json packages/shared/
RUN pnpm install --frozen-lockfile --prod --filter "@dukkan/api..."

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    API_PORT=4000 \
    API_URL=http://127.0.0.1:4000 \
    UPLOADS_DIR=/app/uploads
RUN apk add --no-cache tini && mkdir -p /app/uploads && chown -R node:node /app
COPY --chown=node:node --from=api-prod /app /app/api
COPY --chown=node:node --from=build /app/apps/api/dist /app/api/apps/api/dist
COPY --chown=node:node --from=build /app/packages/config/dist /app/api/packages/config/dist
COPY --chown=node:node --from=build /app/packages/db/dist /app/api/packages/db/dist
COPY --chown=node:node --from=build /app/packages/shared/dist /app/api/packages/shared/dist
COPY --chown=node:node --from=build /app/packages/db/migrations /app/api/packages/db/migrations
COPY --chown=node:node --from=build /app/apps/web/.next/standalone /app/web
COPY --chown=node:node --from=build /app/apps/web/.next/static /app/web/apps/web/.next/static
COPY --chown=node:node --from=build /app/apps/web/public /app/web/apps/web/public
COPY --chown=node:node scripts/start.mjs /app/start.mjs
ENV API_ENTRY=/app/api/apps/api/dist/main.js \
    WEB_ENTRY=/app/web/apps/web/server.js
USER node
EXPOSE 3000
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "/app/start.mjs"]
