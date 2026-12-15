import { parseOrigins } from "@config/helpers/origin.helper";
import { registerAs } from "@nestjs/config";
import { ConfigKey } from "@config/enums/config-key.enum";
import { NodeEnv } from "@config/enums/node-env.enum";

import type { AppConfig, Env } from "@config/types/config.types";

export const appConfig = registerAs(ConfigKey.APP, (): AppConfig => {
  const env = process.env as unknown as Env;
  const nodeEnv = env.NODE_ENV ?? NodeEnv.DEVELOPMENT;
  const isProduction = nodeEnv === NodeEnv.PRODUCTION;

  return {
    nodeEnv,
    isProduction,
    port: Number(env.PORT),
    secureCookies: isProduction,
    trustProxy: String(env.TRUST_PROXY ?? ""),
    corsOrigins: parseOrigins(String(env.CORS_ORIGINS)),
    docsOrigin: String(env.API_DOCS_ORIGIN ?? ""),
    demoTopUpEnabled: env.DEMO_TOP_UP_ENABLED === "true",
  };
});
