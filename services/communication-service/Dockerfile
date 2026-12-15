FROM node:22-bookworm-slim AS build
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.34.7 --activate
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/contracts/package.json packages/contracts/
COPY services/communication-service/package.json services/communication-service/
RUN pnpm install --filter communication-service... --frozen-lockfile
COPY packages/contracts/ packages/contracts/
COPY services/communication-service/ services/communication-service/
RUN pnpm --filter communication-service build

FROM build AS production-deps
RUN CI=true pnpm install --filter communication-service... --prod --frozen-lockfile --offline

FROM node:22-bookworm-slim
WORKDIR /app/services/communication-service
COPY --from=production-deps /app/node_modules /app/node_modules
COPY --from=production-deps /app/packages/contracts/node_modules /app/packages/contracts/node_modules
COPY --from=build /app/packages/contracts/dist /app/packages/contracts/dist
COPY packages/contracts/package.json /app/packages/contracts/
COPY --from=production-deps /app/services/communication-service/node_modules ./node_modules
COPY --from=build /app/services/communication-service/dist ./dist
COPY services/communication-service/package.json ./
ENV NODE_ENV=production PORT=3003
USER node
EXPOSE 3003
CMD ["node", "dist/server.js"]
