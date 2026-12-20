import { startRelay } from "@stayse/contracts/transactional-email";
import { flushApprovals } from "./infrastructure/approval-relay.js";
import "dotenv/config";

import { listenGrpc, shutdownGrpc } from "@stayse/contracts/grpc";
import mongoose from "mongoose";
import { z } from "zod";
import { createPropertiesGrpc } from "./infrastructure/di/container.js";
import app from "./app.js";
import { connectToMongoDB } from "./infrastructure/database/mongodb/connection.js";

const PORT = Number(process.env.PORT) || 3001;

async function startServer(): Promise<void> {
  await connectToMongoDB();
  const token = z.string().min(32).parse(process.env.GRPC_SERVICE_TOKEN);
  const grpcPort = z.coerce.number().int().min(1).max(65535).default(50052).parse(process.env.GRPC_PORT);
  const grpc = createPropertiesGrpc(token);
  await listenGrpc(grpc, grpcPort);

  const stopRelay = startRelay(flushApprovals);
  const http = app.listen(PORT, () => {
    console.log(`Properties service running on port ${PORT}`);
  });
  async function shutdown() {
    if (!http.listening) return;
    await Promise.all([new Promise<void>((resolve) => http.close(() => resolve())), shutdownGrpc(grpc)]);
    await stopRelay();
    await mongoose.disconnect();
  }
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

startServer().catch((error: unknown) => {
  console.error("Failed to start Properties Service:", error);
  process.exit(1);
});
