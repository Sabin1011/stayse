import { HealthController } from "../../presentation/http/controllers/health.controller.js";

export function createContainer(isReady: () => Promise<boolean>) {
  return { healthController: new HealthController(isReady) };
}
