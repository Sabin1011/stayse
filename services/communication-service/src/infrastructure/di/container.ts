import { HealthController } from "../../presentation/http/controllers/health.controller.js";

export function createContainer(isReady: () => Promise<boolean>, cacheConnected: () => boolean, brokerConnected: () => boolean) {
  return { healthController: new HealthController(isReady, cacheConnected, brokerConnected) };
}
