# Imagem do sistema da biblioteca (Next.js standalone + Prisma para as migrações).

FROM node:22-alpine AS base
WORKDIR /app

# ---- dependências ----
FROM base AS deps
COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./
RUN npm ci

# ---- build ----
FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npx prisma generate && npx next build

# ---- Prisma CLI só para rodar as migrações na subida ----
FROM base AS migrator
WORKDIR /opt/prisma
COPY package.json /tmp/package.json
RUN PRISMA_VERSION=$(node -p "require('/tmp/package.json').devDependencies.prisma.replace(/^[^0-9]*/, '')") \
 && npm init -y >/dev/null \
 && npm install --omit=dev --no-audit --no-fund "prisma@${PRISMA_VERSION}" dotenv

# ---- imagem final ----
FROM base AS runner
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3100 \
    HOSTNAME=127.0.0.1
RUN addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
COPY --from=build --chown=app:app /app/public ./public
COPY --from=migrator /opt/prisma /opt/prisma
COPY prisma /opt/prisma/prisma
COPY prisma.config.ts /opt/prisma/prisma.config.ts
COPY deploy/entrypoint.sh /entrypoint.sh
USER app
EXPOSE 3100
ENTRYPOINT ["/bin/sh", "/entrypoint.sh"]
