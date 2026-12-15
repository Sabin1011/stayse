FROM node:22-bookworm-slim

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@10.34.7 --activate

COPY . .

RUN pnpm install --filter booking-service... --frozen-lockfile

RUN pnpm --filter booking-service... build

ENV NODE_ENV=production
ENV PORT=3002

EXPOSE 3002

CMD ["pnpm", "--filter", "booking-service", "start"]