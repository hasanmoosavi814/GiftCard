import type { envSchema } from "@config/schemas/env.schema";
import type { NodeEnv } from "@config/enums/node-env.enum";
import type { z } from "zod";

export type Env = z.infer<typeof envSchema>;

export type AppConfig = {
  port: number;
  nodeEnv: NodeEnv;
  trustProxy: string;
  isProduction: boolean;
  secureCookies: boolean;
  corsOrigins: string[];
  docsOrigin: string;
  demoTopUpEnabled: boolean;
};

export type JwtConfig = {
  accessSecret: string;
  refreshSecret: string;
};
