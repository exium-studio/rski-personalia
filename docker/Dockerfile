# Khusus staging. Production tetap berjalan tanpa Docker.
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Nilai ditanam saat build. .env repo sengaja tidak ikut karena bisa menunjuk production.
ARG REACT_APP_API_BASE_URL
ARG REACT_APP_TINY_MCE_API_KEY
RUN test -n "$REACT_APP_API_BASE_URL" && GENERATE_SOURCEMAP=false npm run build

FROM caddy:2-alpine
COPY docker/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/build /srv
