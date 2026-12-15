import { Server } from "@grpc/grpc-js";
import { authenticatedLookup } from "@stayse/contracts/grpc";
import { PropertyServiceService, type PropertyRequest, type PropertyHost } from "@stayse/contracts/rpc/properties";
import type { PropertyRepository } from "../../application/interfaces/property.repository.js";

export function createPropertyServer(properties: Pick<PropertyRepository, "findPublishedById">, token: string) {
  const server = new Server();
  server.addService(PropertyServiceService, {
    getPropertyHost: authenticatedLookup<PropertyRequest, PropertyHost>(
      token,
      ({ propertyId }) => /^[a-f0-9]{24}$/i.test(propertyId),
      async ({ propertyId }) => {
        const property = await properties.findPublishedById(propertyId);
        return property ? { propertyId, hostId: property.props.hostId } : null;
      },
    ),
  });
  return server;
}
