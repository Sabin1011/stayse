import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { setTimeout } from "node:timers/promises";
import { credentials, Metadata, ServerCredentials, status, type Server } from "@grpc/grpc-js";
import { shutdownGrpc } from "@stayse/contracts/grpc";
import { CommunicationServiceClient } from "@stayse/contracts/rpc/communication";
import type { UserProfile } from "@stayse/contracts/rpc/auth";
import { createUserServer } from "../../../../auth-service/src/presentation/grpc/user.grpc-controller.js";
import { createPropertyServer } from "../../../../properties-service/src/presentation/grpc/property.grpc-controller.js";
import { createDirectory } from "../../infrastructure/di/container.js";
import { RedisCache } from "../../infrastructure/redis/redis-cache.js";
import { createCommunicationServer } from "./communication.grpc-controller.js";

test("host lookup through Communication, Properties and Auth", async (t) => {
  function bind(server: Server) {
    t.after(() => shutdownGrpc(server));
    return new Promise<string>((resolve, reject) => {
      server.bindAsync("127.0.0.1:0", ServerCredentials.createInsecure(), (error, port) => {
        if (error) reject(error);
        else resolve("127.0.0.1:" + port);
      });
    });
  }

  const token = randomUUID();
  const hostId = randomUUID();
  const propertyId = "12345678901234567890abcd";
  let published = true;
  let reads = 0;
  let fail = false;
  const authAddress = await bind(createUserServer({
    async findById(id) {
      reads++;
      if (fail) throw new Error("private database error");
      assert.equal(id, hostId);
      return { id, status: "active", fullName: "Test Host", profileImageUrl: null } as
        import("../../../../auth-service/src/domain/entities/user.entity.js").User;
    },
  }, token));
  const propertiesAddress = await bind(createPropertyServer({
    async findPublishedById(id) {
      assert.equal(id, propertyId);
      return published ? { props: { hostId } } as
        import("../../../../properties-service/src/domain/entities/property.entity.js").Property : null;
    },
  }, token));

  const password = process.env.REDIS_PASSWORD;
  assert.ok(password);
  const cache = new RedisCache({ host: "127.0.0.1", port: Number(process.env.REDIS_PORT ?? 6379), password });
  const key = "profile:" + hostId;
  t.after(async () => {
    await cache.invalidate(key);
    cache.close();
  });
  for (let i = 0; i < 50 && !cache.isConnected(); i++) await setTimeout(100);
  assert.ok(cache.isConnected());

  const directory = createDirectory({ authAddress, propertiesAddress, token }, cache);
  t.after(() => directory.close());
  const address = await bind(createCommunicationServer(directory.getHostProfile, token));
  const client = new CommunicationServiceClient(address, credentials.createInsecure());
  t.after(() => client.close());
  function lookup(id = propertyId, secret = token) {
    const metadata = new Metadata();
    metadata.set("authorization", "Bearer " + secret);
    return new Promise<UserProfile>((resolve, reject) => {
      client.getHostProfile({ propertyId: id }, metadata, { deadline: Date.now() + 5000 },
        (error, profile) => error ? reject(error) : resolve(profile));
    });
  }

  await assert.rejects(lookup(propertyId, randomUUID()), { code: status.UNAUTHENTICATED });
  await assert.rejects(lookup("invalid"), { code: status.INVALID_ARGUMENT });
  const profile = await lookup();
  assert.deepEqual(profile, { id: hostId, fullName: "Test Host", avatarUrl: undefined });
  assert.deepEqual(await lookup(), profile);
  assert.equal(reads, 1);
  published = false;
  await assert.rejects(lookup(), { code: status.NOT_FOUND });
  published = true;
  await cache.invalidate(key);
  fail = true;
  await assert.rejects(lookup(), { code: status.INTERNAL, details: "Lookup failed" });
  fail = false;
  assert.deepEqual(await lookup(), profile);
  assert.equal(reads, 3);
});
