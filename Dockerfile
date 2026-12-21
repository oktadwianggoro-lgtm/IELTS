# Debian-based (not alpine): @ffmpeg-installer/ffmpeg's prebuilt binaries
# are not guaranteed to run against musl libc. VPS/Docker hosts are
# glibc-based too, so this matches the real target (Fase 17/D-047).
FROM node:24-bookworm-slim AS base
WORKDIR /app

# Empty by default — no effect on a real VPS build. Only for building on a
# corporate network with TLS-inspecting proxies, same issue/fix as
# README.md's local `npm install` note and D-007: pass
# `--build-arg NODE_OPTIONS=--use-system-ca`.
ARG NODE_OPTIONS=""
ENV NODE_OPTIONS=$NODE_OPTIONS

FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate --schema=prisma/schema.prisma
RUN npm run build

FROM base AS runner
ENV NODE_ENV=production
RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs nextjs

COPY package.json package-lock.json ./
COPY --from=builder /app/prisma ./prisma
RUN npm ci --omit=dev

COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma7.config.ts ./prisma7.config.ts
COPY --from=builder /app/next.config.ts ./next.config.ts
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
# `prisma db seed` runs prisma/seed.ts directly via tsx (not through
# Next's bundler), so its own raw source imports — lib/auth/password.ts,
# lib/gamification/catalog.ts — must exist as files here too.
COPY --from=builder /app/lib ./lib
# Materials and their importer: `npm run content:import:publish` (docs/DEPLOY.md).
COPY --from=builder /app/content ./content
COPY --from=builder /app/scripts/content ./scripts/content
COPY --from=builder /app/tsconfig.json ./tsconfig.json
COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x ./docker-entrypoint.sh \
  && mkdir -p storage/speaking-recordings \
  && chown -R nextjs:nodejs storage

USER nextjs
EXPOSE 3000
ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["npm", "run", "start"]
