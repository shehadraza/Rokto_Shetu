
import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  PORT: z.coerce.number().int().positive().default(5000),

  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),

  CLIENT_URL: z
    .string()
    .default("http://localhost:3000"),

  SERVER_URL: z
    .string()
    .default("http://localhost:5000"),

  GEMINI_API_KEY: z
    .string()
    .min(1, "GEMINI_API_KEY is required"),

  GEMINI_MODEL: z
    .string()
    .default("gemini-2.5-flash"),

  SSLCOMMERZ_STORE_ID: z.string().default(""),

  SSLCOMMERZ_STORE_PASSWORD: z.string().default(""),

  SSLCOMMERZ_IS_LIVE: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error("Invalid environment configuration:");
  console.error(parsedEnv.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsedEnv.data;
