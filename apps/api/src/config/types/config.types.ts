import type { envSchema } from "@config/schemas/env.schema";
import type { NodeEnv } from "@config/enums/node-env.enum";
import type { z } from "zod";

export type Env = z.infer<typeof envSchema>;

export type AppConfig = {
  port: number;
  nodeEnv: NodeEnv;
  docsOrigin: string;
  trustProxy: string;
  isProduction: boolean;
  corsOrigins: string[];
  secureCookies: boolean;
  demoTopUpEnabled: boolean;
};

export type JwtConfig = {
  accessSecret: string;
  refreshSecret: string;
};
