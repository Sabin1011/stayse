import { timingSafeEqual } from "node:crypto";
import { Server, ServerCredentials, status, type handleUnaryCall } from "@grpc/grpc-js";

export class LookupFailure extends Error {
  constructor(readonly code: status.NOT_FOUND | status.UNAVAILABLE | status.DEADLINE_EXCEEDED) {
    super("Lookup failed");
  }
}

export function authenticatedLookup<Request, Response>(
  token: string,
  isValid: (request: Request) => boolean,
  lookup: (request: Request) => Promise<Response | null>,
): handleUnaryCall<Request, Response> {
  const expected = Buffer.from("Bearer " + token);
  return async (call, callback) => {
    const values = call.metadata.get("authorization");
    const supplied = Buffer.from(values[0] ?? "");
    if (values.length !== 1 || supplied.length !== expected.length ||
        !timingSafeEqual(supplied, expected)) {
      callback({ code: status.UNAUTHENTICATED, details: "Invalid service credentials" });
      return;
    }
    if (!isValid(call.request)) {
      callback({ code: status.INVALID_ARGUMENT, details: "Invalid identifier" });
      return;
    }

    try {
      const result = await lookup(call.request);
      if (result === null) {
        callback({ code: status.NOT_FOUND, details: "Record unavailable" });
        return;
      }
      callback(null, result);
    } catch (error) {
      const code = error instanceof LookupFailure ? error.code : status.INTERNAL;
      callback({ code, details: code === status.NOT_FOUND ? "Record unavailable" : "Lookup failed" });
    }
  };
}

export function listenGrpc(server: Server, port: number) {
  return new Promise<void>((resolve, reject) => {
    server.bindAsync(`0.0.0.0:${port}`, ServerCredentials.createInsecure(), (error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

export function shutdownGrpc(server: Server) {
  return new Promise<void>((resolve) => {
    const timer = setTimeout(() => server.forceShutdown(), 4000);
    server.tryShutdown(() => {
      clearTimeout(timer);
      resolve();
    });
  });
}
