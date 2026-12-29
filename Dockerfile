# ================================
# Stage 1: Dependencies
# ================================
FROM node:20-alpine AS deps

WORKDIR /app

COPY package*.json ./
RUN npm ci


# ================================
# Stage 2: Builder
# ================================
FROM node:20-alpine AS builder

WORKDIR /app

# Receive build-time args.
# No defaults for NEXT_PUBLIC_PTK_URL / NEXT_PUBLIC_API_URL — both CI workflows
# (frontend-staging.yml and frontend-prod.yml) supply them explicitly.
# An omitted arg produces an empty string, which is visibly wrong at runtime
# (falls back to localhost:8000) rather than silently targeting the production domain.
ARG NEXT_PUBLIC_PTK_URL
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_TURNSTILE_SITE_KEY=0x4AAAAAAFPOLA69R-ccC9fv
ARG NODE_ENV=production
ARG NEXT_PUBLIC_AIP_V2_ENABLED=false
ARG NEXT_PUBLIC_AIP_V2_MOCK=false
ARG NEXT_PUBLIC_ENABLE_AI_PENTEST=false

ENV NEXT_PUBLIC_PTK_URL=$NEXT_PUBLIC_PTK_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_TURNSTILE_SITE_KEY=$NEXT_PUBLIC_TURNSTILE_SITE_KEY
ENV NEXT_PUBLIC_AIP_V2_ENABLED=$NEXT_PUBLIC_AIP_V2_ENABLED
ENV NEXT_PUBLIC_AIP_V2_MOCK=$NEXT_PUBLIC_AIP_V2_MOCK
ENV NEXT_PUBLIC_ENABLE_AI_PENTEST=$NEXT_PUBLIC_ENABLE_AI_PENTEST
ENV NODE_ENV=$NODE_ENV
ENV NEXT_TELEMETRY_DISABLED=1

# Copy deps from previous stage
COPY --from=deps /app/node_modules ./node_modules

# Copy source code
COPY . .

# Validate required build arguments before starting the Next.js compiler.
# An empty NEXT_PUBLIC_PTK_URL would bake localhost:8000 into the JS bundle.
RUN test -n "$NEXT_PUBLIC_PTK_URL" || \
      { echo "ERROR: NEXT_PUBLIC_PTK_URL is required (pass --build-arg NEXT_PUBLIC_PTK_URL=https://...)"; exit 1; } && \
    test -n "$NEXT_PUBLIC_API_URL" || \
      { echo "ERROR: NEXT_PUBLIC_API_URL is required (pass --build-arg NEXT_PUBLIC_API_URL=https://...)"; exit 1; }

# Build Next.js app
RUN npm run build


# ================================
# Stage 3: Production Runner
# ================================
FROM node:20-alpine AS production

WORKDIR /app

# Install dumb-init for proper signal handling + curl for healthcheck
RUN for i in 1 2 3 4 5; do apk add --no-cache dumb-init curl && break || { echo "apk add failed (attempt $i/5), retrying in 5s..."; sleep 5; }; done

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nextjs -u 1001

# Copy only what's needed to run the app
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Lets docker/deploy.sh detect a container that's up but not actually serving
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:3000/ || exit 1

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "server.js"]
