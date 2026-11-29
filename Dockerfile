# syntax=docker/dockerfile:1
FROM node:24.22.3-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm install --global pnpm@10.34.9

FROM base AS dependencies
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=personal-site-pnpm,target=/pnpm/store \
    pnpm install --store-dir=/pnpm/store --frozen-lockfile

FROM dependencies AS operations
COPY --chown=node:node . .
RUN mkdir -p public media .next && touch next-env.d.ts && chown node:node media .next next-env.d.ts
USER node
CMD ["pnpm", "payload", "migrate"]

FROM operations AS development
CMD ["pnpm", "exec", "next", "dev", "--hostname", "0.0.0.0"]

FROM dependencies AS build
COPY . .
# Configuration parsing also runs at build time. The random build secret and
# unreachable loopback database are scoped to this step.
RUN mkdir -p public && \
    DATABASE_URL=postgresql://build@127.0.0.1:1/build \
    SITE_URL=http://localhost:3000 \
    PAYLOAD_SECRET="$(node -p 'crypto.randomUUID()')" \
    pnpm build

FROM node:24.22.3-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone/ ./
COPY --from=build --chown=node:node /app/.next/static/ ./.next/static/
COPY --from=build --chown=node:node /app/public/ ./public/
RUN mkdir -p media .next/cache && chown -R node:node media .next/cache
USER node
EXPOSE 3000
CMD ["node", "server.js"]
