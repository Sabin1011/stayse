import { createServer } from "node:http";
import { createApp } from "./app.js";
import { env } from "./config/env.js";

let shuttingDown = false;
const server = createServer(createApp(() => !shuttingDown));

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

  server.close(() => {
    clearTimeout(timeout);
    console.log("Communication service stopped");
  });
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
