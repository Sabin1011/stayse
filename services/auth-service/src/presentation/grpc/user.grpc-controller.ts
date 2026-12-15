import { Server } from "@grpc/grpc-js";
import { authenticatedLookup } from "@stayse/contracts/grpc";
import { UserServiceService, type UserRequest, type UserProfile, type UserContact } from "@stayse/contracts/rpc/auth";
import { z } from "zod";
import type { UserRepository } from "../../application/interfaces/repositories/user-repository.interface.js";

export function createUserServer(users: Pick<UserRepository, "findById">, token: string) {
  const server = new Server();
  const valid = ({ userId }: UserRequest) => z.uuid().safeParse(userId).success;

  server.addService(UserServiceService, {
    getUserById: authenticatedLookup<UserRequest, UserProfile>(token, valid, async ({ userId }) => {
      const user = await users.findById(userId);
      if (!user?.id || user.status !== "active") return null;
      return { id: user.id, fullName: user.fullName, avatarUrl: user.profileImageUrl ?? undefined };
    }),
    getUserContact: authenticatedLookup<UserRequest, UserContact>(token, valid, async ({ userId }) => {
      const user = await users.findById(userId);
      if (!user?.id || user.status !== "active" || !user.isEmailVerified) return null;
      return { userId: user.id, email: user.email.getValue() };
    }),
  });
  return server;
}
