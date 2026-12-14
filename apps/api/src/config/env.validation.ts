import { z } from "zod";
import { DEFAULT_API_PORT, DEFAULT_FRONT_URL } from "@giftcard/config";

/**
 * Every environment variable the API reads, validated once at boot.
 *
 * Failing fast here is deliberate: a missing `JWT_SECRET` must stop the
 * process rather than silently produce unverifiable tokens.
 */
export const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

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
  JWT_ACCESS_TTL: z.string().default("15m"),
  JWT_REFRESH_TTL: z.string().default("7d"),

  /** Comma-separated list of browser origins allowed to call the API. */
  CORS_ORIGINS: z.string().default(DEFAULT_FRONT_URL),

  /**
   * Force-enable the GraphQL sandbox/introspection outside development.
   * Off by default — introspection is a production information leak.
   */
  GRAPHQL_PLAYGROUND: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
});

export type Env = z.infer<typeof envSchema>;

/** `ConfigModule.validate` hook. Throws with a readable summary on failure. */
export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);

  if (!result.success) {
    const details = result.error.issues
      .map(
        (issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`,
      )
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${details}`);
  }

  return result.data;
}
