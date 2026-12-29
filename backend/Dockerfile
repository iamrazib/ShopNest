
# ==========================================
# Stage 1: Install production dependencies
# ==========================================

FROM node:24-alpine AS dependencies

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci --omit=dev \
    && npm cache clean --force


# ==========================================
# Stage 2: Production runtime
# ==========================================

FROM node:24-alpine AS production

LABEL org.opencontainers.image.title="ShopNest Backend"
LABEL org.opencontainers.image.description="ShopNest Express REST API"
LABEL org.opencontainers.image.source="https://github.com/iamrazib/ShopNest"

WORKDIR /app

ARG APP_VERSION=development

ENV NODE_ENV=production \
    BACKEND_HOST=0.0.0.0 \
    BACKEND_PORT=3000 \
    APP_VERSION=${APP_VERSION}

COPY --from=dependencies --chown=node:node \
    /app/node_modules ./node_modules

COPY --chown=node:node package.json package-lock.json ./

COPY --chown=node:node src ./src

USER node

EXPOSE 3000

STOPSIGNAL SIGTERM

HEALTHCHECK --interval=30s \
            --timeout=5s \
            --start-period=15s \
            --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:' + process.env.BACKEND_PORT + '/api/health', { signal: AbortSignal.timeout(4000) }).then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "src/server.js"]
