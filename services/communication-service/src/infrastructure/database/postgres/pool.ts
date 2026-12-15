import { Pool } from "pg";
import { env } from "../../../config/env.js";

export const postgresPool = new Pool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  database: env.DB_NAME,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 1500,
  statement_timeout: 2000,
});

postgresPool.on("error", (error) => {
  console.error("Idle communication database connection failed", error.message);
});

export async function databaseReady(): Promise<boolean> {
  try {
    await postgresPool.query({
      text: "SELECT 1 FROM public.notifications LIMIT 0",
    });
    return true;
  } catch {
    return false;
  }
}
