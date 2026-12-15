import { credentials, status, Metadata, type ServiceError } from "@grpc/grpc-js";
import { LookupFailure } from "@stayse/contracts/grpc";
import { UserServiceClient, type UserContact, type UserProfile } from "@stayse/contracts/rpc/auth";
import { PropertyServiceClient, type PropertyHost } from "@stayse/contracts/rpc/properties";
import { z } from "zod";
import type { Cache } from "../../application/interfaces/cache.js";
import type { UserGateway } from "../../application/interfaces/user.gateway.js";
import type { PropertyGateway } from "../../application/interfaces/property.gateway.js";

type Lookup<T> = (metadata: Metadata, options: { deadline: number },
  callback: (error: ServiceError | null, value: T) => void) => void;

export function createGateways(
  config: { authAddress: string; propertiesAddress: string; token: string },
  cache: Cache,
) {
  const auth = new UserServiceClient(config.authAddress, credentials.createInsecure());
  const properties = new PropertyServiceClient(config.propertiesAddress, credentials.createInsecure());

  function lookup<T>(invoke: Lookup<T>) {
    const metadata = new Metadata();
    metadata.set("authorization", "Bearer " + config.token);
    return new Promise<T>((resolve, reject) => {
      invoke(metadata, { deadline: Date.now() + 2000 }, (error, value) => {
        if (!error) return resolve(value);
        const { code } = error;
        if (code === status.NOT_FOUND || code === status.UNAVAILABLE || code === status.DEADLINE_EXCEEDED) {
          reject(new LookupFailure(code));
        } else {
          reject(error);
        }
      });
    });
  }

  const users: UserGateway = {
    getUserById(userId) {
      const profile = z.object({
        id: z.literal(userId.toLowerCase()),
        fullName: z.string(),
        avatarUrl: z.string().optional(),
      });
      return cache.getOrLoad<UserProfile>(
        "profile:" + userId.toLowerCase(), profile, 900,
        () => lookup<UserProfile>((...args) => auth.getUserById({ userId }, ...args)),
      );
    },
    getUserContact(userId) {
      return lookup<UserContact>((...args) => auth.getUserContact({ userId }, ...args));
    },
  };

  const listings: PropertyGateway = {
    getPropertyHost(propertyId) {
      return lookup<PropertyHost>((...args) => properties.getPropertyHost({ propertyId }, ...args));
    },
  };

  return {
    users,
    properties: listings,
    close() {
      auth.close();
      properties.close();
    },
  };
}
