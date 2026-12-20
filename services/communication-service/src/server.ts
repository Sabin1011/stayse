import { authMailer, emailSubscription } from "./infrastructure/email-subscription.js";
import { listenGrpc, shutdownGrpc } from "@stayse/contracts/grpc";
import { createCommunicationServer } from "./presentation/grpc/communication.grpc-controller.js";
import { createDirectory } from "./infrastructure/di/container.js";
import { createServer } from "node:http";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { databaseReady, postgresPool } from "./infrastructure/database/postgres/pool.js";
import { RedisCache } from "./infrastructure/redis/redis-cache.js";

import { Broker, brokerOptions } from "./infrastructure/rabbitmq/broker.js";

const broker = new Broker(brokerOptions(env.RABBITMQ_HOST, env.RABBITMQ_PORT, env.RABBITMQ_PASSWORD), [
  emailSubscription(postgresPool, authMailer(env.AUTH_SERVICE_INTERNAL_URL, env.INTERNAL_SERVICE_SECRET)),
]);
broker.start();
const cache = new RedisCache({
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  password: env.REDIS_PASSWORD,
});

const directory = createDirectory({
  authAddress: env.AUTH_GRPC_ADDRESS,
  propertiesAddress: env.PROPERTIES_GRPC_ADDRESS,
  token: env.GRPC_SERVICE_TOKEN,
}, cache);

const grpc = createCommunicationServer(directory.getHostProfile, env.GRPC_SERVICE_TOKEN);
await listenGrpc(grpc, env.GRPC_PORT);

let shuttingDown = false;
const server = createServer(createApp(
  async () => !shuttingDown && databaseReady(),
  () => cache.isConnected(),
  () => broker.isConnected(),
  { secret: env.INTERNAL_SERVICE_SECRET, publisher: broker },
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

  const draining = shutdownGrpc(grpc);
  server.close(async () => {
    await Promise.all([draining, broker.close()]);
    directory.close();
    cache.close();
    await postgresPool.end();
    clearTimeout(timeout);
    console.log("Communication service stopped");
  });
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
