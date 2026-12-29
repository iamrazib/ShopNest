
# ==========================================
# Stage 1: Build React application
# ==========================================

FROM node:24-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci

COPY . .

RUN npm run build


# ==========================================
# Stage 2: Nginx production runtime
# ==========================================

FROM nginx:alpine AS production

LABEL org.opencontainers.image.title="ShopNest Frontend"
LABEL org.opencontainers.image.description="ShopNest React E-commerce Frontend"
LABEL org.opencontainers.image.source="https://github.com/iamrazib/ShopNest"

ARG APP_VERSION=development

LABEL org.opencontainers.image.version="${APP_VERSION}"

RUN rm -rf /usr/share/nginx/html/*

COPY --from=builder /app/dist /usr/share/nginx/html

COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=30s \
            --timeout=5s \
            --start-period=10s \
            --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1/healthz || exit 1

CMD ["nginx", "-g", "daemon off;"]
