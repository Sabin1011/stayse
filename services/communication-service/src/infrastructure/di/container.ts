import type { Cache } from "../../application/interfaces/cache.js";
import { GetHostProfile } from "../../application/use-cases/get-host-profile.use-case.js";
import { createGateways } from "../grpc/gateways.js";
import { HealthController } from "../../presentation/http/controllers/health.controller.js";

export function createContainer(isReady: () => Promise<boolean>, cacheConnected: () => boolean, brokerConnected: () => boolean) {
  return { healthController: new HealthController(isReady, cacheConnected, brokerConnected) };
}
export function createDirectory(config: Parameters<typeof createGateways>[0], cache: Cache) {
  const gateways = createGateways(config, cache);
  return {
    ...gateways,
    getHostProfile: new GetHostProfile(gateways.properties, gateways.users),
  };
}
