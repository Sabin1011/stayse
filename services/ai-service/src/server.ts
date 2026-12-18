import { createApp } from "./app.js";
import { env } from "./infrastructure/config/env.js";
import { chat } from "./infrastructure/di/container.js";

createApp(chat).listen(env.AI_SERVICE_PORT, () => {
  console.log(`AI service listening on port ${env.AI_SERVICE_PORT}`);
});
