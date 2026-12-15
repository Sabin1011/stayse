import { HealthController } from "../../presentation/http/controllers/health.controller.js";

export function createContainer(isReady: () => boolean) {
  return { healthController: new HealthController(isReady) };
}
