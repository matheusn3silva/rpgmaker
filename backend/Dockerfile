# ── Dependências (todas, inclusive dev — necessárias para compilar) ──
FROM node:22-alpine AS deps
WORKDIR /app
COPY package*.json ./
COPY prisma ./prisma/
RUN npm ci && npx prisma generate

# ── Desenvolvimento: hot reload (usado pelo docker-compose.override.yml) ──
FROM deps AS dev
COPY . .
EXPOSE 3000
CMD ["sh", "-c", "npx prisma migrate deploy && npx prisma db seed && npm run start:dev"]

# ── Build: compila TypeScript → dist/ ──
FROM deps AS build
COPY . .
RUN npm run build

# ── Produção: só dependências de runtime + código compilado ──
FROM node:22-alpine AS prod
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
COPY prisma ./prisma/
RUN npm ci --omit=dev && npx prisma generate && npm cache clean --force
COPY --from=build /app/dist ./dist
EXPOSE 3000
# Aplica migrations, roda o seed (idempotente) e sobe a API. O mesmo que "npm run start:prod",
# mas sem o npm ficando aberto (~40 MB a menos) e com o node recebendo o sinal de parada (exec).
CMD ["sh", "-c", "npx prisma migrate deploy && npx prisma db seed && exec node dist/main.js"]
