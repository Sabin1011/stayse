import assert from "node:assert/strict";
import test from "node:test";
import type { Request, Response } from "express";
import jwt from "jsonwebtoken";

test("booking routes enforce roles before calling controllers", async (t) => {
  const secret = "booking-test-only";
  Object.assign(process.env, {
    DB_HOST: "localhost", DB_NAME: "test", DB_USER: "test", DB_PASSWORD: "test",
    JWT_ACCESS_SECRET: secret, RAZORPAY_KEY_ID: "test", RAZORPAY_KEY_SECRET: "test",
  });

  const controllers = await import("../../infrastructure/di/container.js");
  const success = async (_req: Request, res: Response) => {
    res.status(200).json({});
  };
  t.mock.method(controllers.bookingController, "create", success);
  t.mock.method(controllers.propertyInventoryController, "create", success);
  t.mock.method(controllers.hostBookingController, "getMine", success);
  t.mock.method(controllers.hostBookingController, "getOne", success);
  t.mock.method(controllers.guestTripController, "getMine", success);
  t.mock.method(controllers.guestTripController, "getOne", success);
  t.mock.method(controllers.paymentController, "createOrder", success);
  t.mock.method(controllers.paymentController, "verifyPayment", success);
  t.mock.method(controllers.paymentController, "recordPaymentFailure", success);

  const { default: router } = await import("./booking.routes.js");
  function request(method: string, url: string, roles?: string[]) {
    const token = jwt.sign({ email: "user@example.com", roles }, secret, {
      subject: "user", issuer: "stayse-auth-service", audience: "stayse-api",
    });
    const headers = roles ? { authorization: `Bearer ${token}` } : {};
    return new Promise<number>((resolve, reject) => {
      const res = {
        status(code: number) {
          return { json: () => resolve(code) };
        },
      };
      router({ method, url, headers } as Request, res as Response, reject);
    });
  }

  for (const [method, url, required] of [
    ["POST", "/inventory", "host"],
    ["GET", "/host", "host"],
    ["GET", "/host/123", "host"],
    ["GET", "/trips", "guest"],
    ["GET", "/trips/123", "guest"],
    ["POST", "/", "guest"],
    ["POST", "/123/payments/order", "guest"],
    ["POST", "/123/payments/verify", "guest"],
    ["POST", "/123/payments/failed", "guest"],
  ] as const) {
    assert.equal(await request(method, url), 401, url);
    for (const roles of [[], ["admin"], ["guest"], ["host"], ["guest", "host"]]) {
      const expected = roles.includes(required) ? 200 : 403;
      assert.equal(await request(method, url, roles), expected, url);
    }
  }
});
