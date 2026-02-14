# syntax=docker/dockerfile:1.7

FROM node:20-bookworm-slim AS base

WORKDIR /app

# Prisma generate requires DATABASE_URL to exist at build time.
ENV DATABASE_URL=postgresql://postgres:postgres@localhost:5432/colengi?schema=public
ENV TURBO_ENV_MODE=loose

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates openssl \
  && rm -rf /var/lib/apt/lists/* \
  && npm install -g bun@1.3.2

FROM base AS deps

COPY bun.lock package.json turbo.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/scheduler/package.json apps/scheduler/package.json
COPY apps/web/package.json apps/web/package.json
COPY apps/worker/package.json apps/worker/package.json
COPY packages/config-eslint/package.json packages/config-eslint/package.json
COPY packages/config-typescript/package.json packages/config-typescript/package.json
COPY packages/database/package.json packages/database/package.json

RUN for i in 1 2 3; do bun install --frozen-lockfile && exit 0; echo "bun install attempt ${i} failed, retrying..."; sleep 5; done; exit 1

FROM deps AS build

COPY . .
RUN bun run build -- --filter=@repo/api...

FROM base AS runner

ENV NODE_ENV=production
WORKDIR /app

COPY --from=build /app /app

EXPOSE 3001

CMD ["node", "apps/api/dist/index.js"]
