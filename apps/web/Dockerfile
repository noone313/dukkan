# syntax=docker/dockerfile:1
# Build context: repository root.  docker build -f apps/web/Dockerfile .

FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS build
ENV NEXT_STANDALONE=1
COPY . .
RUN pnpm install --frozen-lockfile
# API_URL only matters at runtime for the /api rewrite; the build needs no DB.
RUN pnpm --filter "@dukkan/web..." build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
# Standalone output mirrors the monorepo layout thanks to outputFileTracingRoot.
COPY --from=build /app/apps/web/.next/standalone ./
COPY --from=build /app/apps/web/.next/static apps/web/.next/static
USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
