import { Server } from "@grpc/grpc-js";
import { authenticatedLookup } from "@stayse/contracts/grpc";
import type { UserProfile } from "@stayse/contracts/rpc/auth";
import { CommunicationServiceService } from "@stayse/contracts/rpc/communication";
import type { PropertyRequest } from "@stayse/contracts/rpc/properties";
import type { GetHostProfile } from "../../application/use-cases/get-host-profile.use-case.js";

export function createCommunicationServer(hosts: GetHostProfile, token: string) {
  const server = new Server();
  server.addService(CommunicationServiceService, {
    getHostProfile: authenticatedLookup<PropertyRequest, UserProfile>(
      token,
      ({ propertyId }) => /^[a-f0-9]{24}$/i.test(propertyId),
      ({ propertyId }) => hosts.execute(propertyId),
    ),
  });
  return server;
}
