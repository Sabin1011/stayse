import "dotenv/config";
import { z } from "zod";

export const env = z.object({
  INTERNAL_SERVICE_SECRET: z.string().min(1),
  AUTH_SERVICE_INTERNAL_URL: z.url().default("http://127.0.0.1:3000/auth"),
  GRPC_PORT: z.coerce.number().int().min(1).max(65535).default(50053),
  AUTH_GRPC_ADDRESS: z.string().min(1).default("127.0.0.1:50051"),
  PROPERTIES_GRPC_ADDRESS: z.string().min(1).default("127.0.0.1:50052"),
  GRPC_SERVICE_TOKEN: z.string().min(32),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3003),
  RABBITMQ_HOST: z.string().min(1).default("127.0.0.1"),
  RABBITMQ_PORT: z.coerce.number().int().min(1).max(65535).default(5672),
  RABBITMQ_PASSWORD: z.string().min(1),
  REDIS_HOST: z.string().min(1).default("127.0.0.1"),
  REDIS_PORT: z.coerce.number().int().min(1).max(65535).default(6379),
  REDIS_PASSWORD: z.string().min(1),
  DB_HOST: z.string().min(1),
  DB_PORT: z.coerce.number().int().min(1).max(65535).default(5432),
  DB_NAME: z.string().min(1),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string().min(1),
}).parse(process.env);
