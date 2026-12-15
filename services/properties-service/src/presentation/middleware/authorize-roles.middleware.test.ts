import assert from "node:assert/strict";
import test from "node:test";
import type { Request, Response } from "express";
import { AuthorizeAdminMiddleware } from "./authorize-admin.middleware.js";
import { AuthorizeHostMiddleware } from "./authorize-host.middleware.js";
import { requireRole } from "./authorize-roles.middleware.js";

test("property permissions require an explicit matching role", () => {
  const guards = [
    new AuthorizeAdminMiddleware().handle,
    new AuthorizeHostMiddleware().handle,
    requireRole("guest"),
    requireRole("guest", "host"),
  ];
  for (const [roles, expected] of [
    [undefined, [401, 401, 401, 401]],
    [[], [403, 403, 403, 403]],
    [["ADMIN", "Host"], [403, 403, 403, 403]],
    [["guest"], [403, 403, 200, 200]],
    [["host"], [403, 200, 403, 200]],
    [["admin"], [200, 403, 403, 403]],
    [["guest", "host"], [403, 200, 200, 200]],
  ] as const) {
    const actual = guards.map((guard) => {
      let status = 0;
      const req = { auth: roles && { roles } } as unknown as Request;
      const res = {
        status(code: number) {
          status = code;
          return { json: () => {} };
        },
      } as Response;
      guard(req, res, () => { status = 200; });
      return status;
    });
    assert.deepEqual(actual, expected);
  }
});
