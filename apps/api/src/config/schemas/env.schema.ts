import { DEFAULT_API_PORT, DEFAULT_FRONT_URL } from "@giftcard/config";
import { isExactOrigin, parseOrigins } from "@config/helpers/origin.helper";
import { NodeEnv } from "@config/enums/node-env.enum";
import { z } from "zod";

export const envSchema = z
  .object({
    NODE_ENV: z.enum(NodeEnv).default(NodeEnv.DEVELOPMENT),

    PORT: z.coerce.number().int().positive().default(DEFAULT_API_PORT),

    DATABASE_URL: z
      .string()
      .min(1, "DATABASE_URL is required")
      .refine(
        (v) => v.startsWith("postgres://") || v.startsWith("postgresql://"),
        "DATABASE_URL must be a PostgreSQL connection string",
      ),

    JWT_SECRET: z
      .string()
      .min(32, "JWT_SECRET must be at least 32 characters long"),
    JWT_REFRESH_SECRET: z
      .string()
      .min(32, "JWT_REFRESH_SECRET must be at least 32 characters long"),

    CORS_ORIGINS: z
      .string()
      .default(DEFAULT_FRONT_URL)
      .refine(
        (value) =>
          parseOrigins(value).length > 0 &&
          parseOrigins(value).every(isExactOrigin),
        "CORS_ORIGINS must list exact origins such as https://app.example.com",
      ),

    TRUST_PROXY: z.string().trim().default(""),

    API_DOCS_ORIGIN: z
      .string()
      .trim()
      .default("")
      .refine(
        (value) => value === "" || isExactOrigin(value),
        "API_DOCS_ORIGIN must be empty or one exact origin such as http://localhost:4000",
      ),

    DEMO_TOP_UP_ENABLED: z.enum(["true", "false"]).default("false"),
  })
  .refine((env) => env.JWT_SECRET !== env.JWT_REFRESH_SECRET, {
    path: ["JWT_REFRESH_SECRET"],
    message: "JWT_REFRESH_SECRET must differ from JWT_SECRET",
  });
