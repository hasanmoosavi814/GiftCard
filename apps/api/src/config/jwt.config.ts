import { registerAs } from "@nestjs/config";
import { ConfigKey } from "@config/enums/config-key.enum";

import type { JwtConfig } from "@config/types/config.types";

export const jwtConfig = registerAs(ConfigKey.JWT, (): JwtConfig => ({
  accessSecret: String(process.env.JWT_SECRET),
  refreshSecret: String(process.env.JWT_REFRESH_SECRET),
}));
