FROM node:22-bookworm-slim AS build
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.34.7 --activate
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY services/ai-service/package.json services/ai-service/
RUN pnpm install --filter ai-service... --frozen-lockfile
COPY services/ai-service/ services/ai-service/
RUN pnpm --filter ai-service build

FROM build AS production-deps
RUN CI=true pnpm install --filter ai-service... --prod --frozen-lockfile --offline

FROM node:22-bookworm-slim
WORKDIR /app/services/ai-service
COPY --from=production-deps /app/node_modules /app/node_modules
COPY --from=production-deps /app/services/ai-service/node_modules ./node_modules
COPY --from=build /app/services/ai-service/dist ./dist
COPY services/ai-service/package.json ./
ENV NODE_ENV=production AI_SERVICE_PORT=3004
RUN mkdir -p /app/.cache/models && chown node:node /app/.cache/models
USER node
EXPOSE 3004
CMD ["node", "dist/server.js"]
