import "dotenv/config";
import { listenGrpc, shutdownGrpc } from "@stayse/contracts/grpc";
import app from "./app.js";
import { env } from "./config/env.js";
import { createAuthGrpc } from "./infrastructure/di/container.js";
import { postgresPool } from "./infrastructure/database/postgres/pool.js";

const grpc = createAuthGrpc(env.GRPC_SERVICE_TOKEN);
await listenGrpc(grpc, env.GRPC_PORT);
const http = app.listen(env.PORT, "0.0.0.0", () => {
  console.log(`Auth listening on HTTP ${env.PORT} and gRPC ${env.GRPC_PORT}`);
});

async function shutdown() {
  if (!http.listening) return;
  await Promise.all([new Promise<void>((resolve) => http.close(() => resolve())), shutdownGrpc(grpc)]);
  await postgresPool.end();
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
