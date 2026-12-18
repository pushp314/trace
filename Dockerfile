# ==============================================================================
# TRACE v1.0 Alpha — Production Multi-Stage Dockerfile
# ==============================================================================

FROM node:22-alpine AS base
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl

# ------------------------------------------------------------------------------
# Stage 1: Install dependencies & generate Prisma Client
# ------------------------------------------------------------------------------
FROM base AS deps
COPY package.json package-lock.json ./
COPY prisma ./prisma/
RUN npm ci --no-audit --no-fund
RUN npx prisma generate

# ------------------------------------------------------------------------------
# Stage 2: Sync local Pyodide runtime & compile Next.js standalone bundle
# ------------------------------------------------------------------------------
FROM base AS builder
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
# Placeholder URL used strictly during Next.js build analysis (never baked into runtime secrets)
ENV DATABASE_URL="postgresql://trace_build:trace_build@127.0.0.1:5432/trace_build?schema=public"

COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run pyodide:sync
RUN npx next build

# ------------------------------------------------------------------------------
# Stage 3: Minimal unprivileged runtime container
# ------------------------------------------------------------------------------
FROM node:22-alpine AS runner
WORKDIR /app
RUN apk add --no-cache openssl curl

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/prisma ./prisma
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/node_modules/.prisma ./node_modules/.prisma

USER nextjs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD curl -fsS http://127.0.0.1:3000/api/health >/dev/null || exit 1

CMD ["node", "server.js"]
