# syntax=docker/dockerfile:1.7

FROM node:20-bookworm-slim AS base

WORKDIR /app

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

ARG NEXT_PUBLIC_API_URL=http://localhost:3001
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}

COPY . .
RUN bun run build -- --filter=web...

FROM base AS runner

ENV NODE_ENV=production
WORKDIR /app

COPY --from=build /app /app

EXPOSE 3000

CMD ["bun", "run", "--cwd", "apps/web", "start", "--", "-p", "3000", "-H", "0.0.0.0"]
