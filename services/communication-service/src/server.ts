import { createServer } from "node:http";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { databaseReady, postgresPool } from "./infrastructure/database/postgres/pool.js";
import { RedisCache } from "./infrastructure/redis/redis-cache.js";

import { Broker, brokerOptions } from "./infrastructure/rabbitmq/broker.js";

const broker = new Broker(brokerOptions(env.RABBITMQ_HOST, env.RABBITMQ_PORT, env.RABBITMQ_PASSWORD));
broker.start();
const cache = new RedisCache({
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  password: env.REDIS_PASSWORD,
});

let shuttingDown = false;
const server = createServer(createApp(
  async () => !shuttingDown && databaseReady(),
  () => cache.isConnected(),
  () => broker.isConnected(),
));

server.listen(env.PORT, "0.0.0.0", () => {
  console.log(`Communication service listening on port ${env.PORT}`);
});

function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;

  const timeout = setTimeout(() => {
    console.error("Communication service shutdown timed out");
    process.exit(1);
  }, 8000);
  timeout.unref();

  server.close(async () => {
    await broker.close();
    cache.close();
    await postgresPool.end();
    clearTimeout(timeout);
    console.log("Communication service stopped");
  });
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
