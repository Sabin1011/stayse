import { Pool } from "pg";
import { env } from "../../../config/env.js";

export const postgresPool = new Pool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  database: env.DB_NAME,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 30000,
  max: 10,
});

postgresPool.on("error", (error) => {
  console.error("Unexpected Booking Service PostgreSQL error:", error);
});