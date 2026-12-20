import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { Pool } from "pg";
import { ManageUsers } from "../../../../application/use-cases/manage-users.use-case.js";
import { PostgresAdminUsers } from "./postgres-admin-users.repository.js";

test("directory filters, access transitions and refresh session revocation", {
  skip: !process.env.ADMIN_USERS_TEST_DATABASE_URL,
}, async (t) => {
  const pool = new Pool({
    connectionString: process.env.ADMIN_USERS_TEST_DATABASE_URL,
    options: "-c search_path=pg_temp", max: 1, idleTimeoutMillis: 0,
  });
  t.after(() => pool.end());
  await pool.query(`
    CREATE TEMP TABLE users AS SELECT id, full_name, email, status, created_at,
      updated_at, email_verified_at, profile_image_url FROM public.users WITH NO DATA;
    CREATE TEMP TABLE roles (id int, name text);
    CREATE TEMP TABLE user_roles (user_id uuid, role_id int);
    CREATE TEMP TABLE refresh_sessions (user_id uuid, revoked_at timestamptz);
    INSERT INTO roles VALUES (1, 'admin'), (2, 'host'), (3, 'guest');
  `);
  const admin = randomUUID();
  const host = randomUUID();
  const pending = randomUUID();
  await pool.query(`INSERT INTO users (id, full_name, email, status) VALUES
    ($1, 'Admin', 'admin@example.com', 'active'),
    ($2, 'Host', 'host@example.com', 'active'),
    ($3, 'Pending', 'pending@example.com', 'pending_verification')`, [admin, host, pending]);
  await pool.query("INSERT INTO user_roles VALUES ($1, 1), ($2, 2), ($2, 3)", [admin, host]);
  await pool.query("INSERT INTO refresh_sessions (user_id) VALUES ($1), ($2)", [admin, host]);
  const users = new ManageUsers(new PostgresAdminUsers(pool));
  const result = await users.list({ q: "HOST@", page: 1, limit: 10, role: "host", status: "active" });
  assert.equal(result.total, 1);
  assert.deepEqual(result.users[0]?.roles, ["guest", "host"]);
  assert.equal(await users.changeAccess(host, host, "suspended"), false);
  assert.equal(await users.changeAccess(randomUUID(), admin, "suspended"), false);
  assert.equal(await users.changeAccess(admin, pending, "active"), false);
  assert.equal(await users.changeAccess(admin, host, "suspended"), true);
  assert.equal((await users.find(host))?.status, "suspended");
  assert.equal(await users.changeAccess(admin, host, "suspended"), false);
  assert.equal(await users.changeAccess(admin, host, "active"), true);
  assert.equal((await users.find(host))?.status, "active");
  const revoked = await pool.query("SELECT user_id FROM refresh_sessions WHERE revoked_at IS NOT NULL");
  assert.deepEqual(revoked.rows, [{ user_id: host }]);
});
