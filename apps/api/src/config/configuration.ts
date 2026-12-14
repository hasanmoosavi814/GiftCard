import { registerAs } from "@nestjs/config";
import type { JwtSignOptions } from "@nestjs/jwt";
import type { Env } from "./env.validation";

/**
 * `jsonwebtoken` narrows TTLs to a template-literal union ("15m", "7d", ...).
 * The value arrives from the environment as a plain string, so the assertion
 * happens once here rather than at every call site.
 */
export type JwtTtl = JwtSignOptions["expiresIn"];

/** Strongly typed slices of the validated environment. */
export interface AppConfig {
  nodeEnv: Env["NODE_ENV"];
  port: number;
  isProduction: boolean;
  isDevelopment: boolean;
  corsOrigins: string[];
  graphqlPlayground: boolean;
}

export interface JwtConfig {
  accessSecret: string;
  refreshSecret: string;
  accessTtl: JwtTtl;
  refreshTtl: JwtTtl;
}

function parseOrigins(value: string): string[] {
  return value
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export const appConfig = registerAs("app", (): AppConfig => {
  const env = process.env as unknown as Env;
  const nodeEnv = (env.NODE_ENV ?? "development") as Env["NODE_ENV"];

  return {
    nodeEnv,
    port: Number(env.PORT),
    isProduction: nodeEnv === "production",
    isDevelopment: nodeEnv === "development",
    corsOrigins: parseOrigins(String(env.CORS_ORIGINS)),
    // The sandbox is a development affordance; it can be force-enabled for a
    // staging environment via GRAPHQL_PLAYGROUND=true.
    graphqlPlayground:
      nodeEnv === "development" || String(env.GRAPHQL_PLAYGROUND) === "true",
  };
});

export const jwtConfig = registerAs("jwt", (): JwtConfig => ({
  accessSecret: String(process.env.JWT_SECRET),
  refreshSecret: String(process.env.JWT_REFRESH_SECRET),
  accessTtl: String(process.env.JWT_ACCESS_TTL ?? "15m") as JwtTtl,
  refreshTtl: String(process.env.JWT_REFRESH_TTL ?? "7d") as JwtTtl,
}));
