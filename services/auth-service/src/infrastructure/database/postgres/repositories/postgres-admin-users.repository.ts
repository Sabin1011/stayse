import type { Pool } from "pg";
import type { AdminUsers, UserFilters, UserSummary } from "../../../../application/use-cases/manage-users.use-case.js";

const projection = `
  SELECT u.id, u.full_name AS "fullName", u.email, u.status,
    u.profile_image_url AS "profileImageUrl", u.email_verified_at AS "emailVerifiedAt",
    u.created_at AS "createdAt", u.updated_at AS "updatedAt",
    ARRAY(SELECT r.name FROM user_roles ur JOIN roles r ON r.id = ur.role_id
          WHERE ur.user_id = u.id ORDER BY r.name) AS roles
  FROM users u`;

export class PostgresAdminUsers implements AdminUsers {
  constructor(private readonly pool: Pool) {}

  async list({ page, limit, q, role, status }: UserFilters) {
    const where = `WHERE ($1 = '' OR strpos(lower(u.full_name), lower($1)) > 0
      OR strpos(lower(u.email), lower($1)) > 0 OR u.id::text = $1)
      AND ($2::text IS NULL OR u.status::text = $2)
      AND ($3::text IS NULL OR EXISTS (
        SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id
        WHERE ur.user_id = u.id AND r.name = $3))`;
    const args = [q, status, role];
    const [rows, count] = await Promise.all([
      this.pool.query<UserSummary>(`${projection} ${where}
        ORDER BY u.created_at DESC, u.id LIMIT $4 OFFSET $5`, [...args, limit, (page - 1) * limit]),
      this.pool.query(`SELECT count(*)::int AS total FROM users u ${where}`, args),
    ]);
    return { users: rows.rows, total: count.rows[0].total };
  }

  async find(id: string) {
    const result = await this.pool.query<UserSummary>(projection + " WHERE u.id = $1", [id]);
    return result.rows[0] ?? null;
  }

  async changeAccess(id: string, status: "active" | "suspended") {
    // Check the previous state and admin exclusion in the same write as session revocation.
    const result = await this.pool.query(`
      WITH changed AS (
        UPDATE users u SET status = $2, updated_at = now()
        WHERE u.id = $1 AND u.status = $3 AND NOT EXISTS (
          SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id
          WHERE ur.user_id = u.id AND r.name = 'admin')
        RETURNING u.id
      ), revoked AS (
        UPDATE refresh_sessions SET revoked_at = now()
        WHERE user_id IN (SELECT id FROM changed) AND revoked_at IS NULL AND $4
      )
      SELECT id FROM changed`, [id, status, status === "active" ? "suspended" : "active", status === "suspended"]);
    return result.rowCount === 1;
  }
}
