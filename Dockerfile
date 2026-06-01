# syntax=docker/dockerfile:1

# Single image that contains the whole app: the NestJS API serves the
# pre-built React SPA from the same origin (plus /api and the WebSocket).

# ---------------------------------------------------------------------------
# Stage 1 — build the React SPA (static files in /fe/build/client)
# ---------------------------------------------------------------------------
FROM node:20-slim AS frontend
WORKDIR /fe
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
# No VITE_API_URL -> the SPA talks to its own origin (served by Nest).
RUN npm run build

# ---------------------------------------------------------------------------
# Stage 2 — build the NestJS backend (-> /be/dist, generated Prisma client)
# ---------------------------------------------------------------------------
FROM node:20-slim AS backend
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /be
COPY backend/package*.json ./
RUN npm ci
COPY backend/ ./
RUN npx prisma generate && npm run build

# ---------------------------------------------------------------------------
# Stage 3 — runtime image
# ---------------------------------------------------------------------------
FROM node:20-slim AS runtime
ENV NODE_ENV=production
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app

# Backend: built code, deps (incl. Prisma CLI for migrations) and schema.
COPY --from=backend /be/node_modules ./node_modules
COPY --from=backend /be/dist ./dist
COPY --from=backend /be/generated ./generated
COPY --from=backend /be/prisma ./prisma
COPY --from=backend /be/prisma.config.ts ./prisma.config.ts
COPY --from=backend /be/package.json ./package.json

# Frontend: static SPA that Nest will serve from ./client.
COPY --from=frontend /fe/build/client ./client

COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x docker-entrypoint.sh && mkdir -p uploads

EXPOSE 3000
ENTRYPOINT ["./docker-entrypoint.sh"]
