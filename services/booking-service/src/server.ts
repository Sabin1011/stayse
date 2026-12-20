import { startRelay } from "@stayse/contracts/transactional-email";
import { flushConfirmations } from "./infrastructure/confirmation-relay.js";
import app from "./app.js";
import { env } from "./config/env.js";
import { postgresPool } from "./infrastructure/database/postgres/pool.js";

const stopRelay = startRelay(flushConfirmations);
const server = app.listen(env.PORT, "0.0.0.0", () => {
  console.log(`Booking Service running on port ${env.PORT}`);
});

async function shutdown() {
  console.log("Shutting down Booking Service...");

  server.close(async () => {
    await stopRelay();
    await postgresPool.end();
    process.exit(0);
  });
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);