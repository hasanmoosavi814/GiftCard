import { CORS_PREFLIGHT_MAX_AGE_SECONDS } from "@common/utils/http.constants";
import { CORS_ALLOWED_HEADERS } from "@common/utils/http.constants";
import { CORS_EXPOSED_HEADERS } from "@common/utils/http.constants";
import { createRequestLogger } from "@common/middleware/log-request.middleware";
import { JSON_BODY_LIMIT } from "@common/utils/http.constants";
import { assignRequestId } from "@common/middleware/request-id.middleware";
import { preventCaching } from "@common/middleware/prevent-caching.middleware";
import { ConfigService } from "@nestjs/config";
import { CORS_METHODS } from "@common/utils/http.constants";
import { HealthRoute } from "@health";
import { API_PREFIX } from "@common/utils/http.constants";
import { serveDocs } from "@docs/helpers/openapi.helper";
import { ConfigKey } from "@config/enums/config-key.enum";

import type { NestExpressApplication } from "@nestjs/platform-express";
import type { AppConfig } from "@config/types/config.types";

import helmet from "helmet";

export const configureApp = (app: NestExpressApplication): AppConfig => {
  const config = app.get(ConfigService).getOrThrow<AppConfig>(ConfigKey.APP);

  if (config.trustProxy) app.set("trust proxy", config.trustProxy);

  app.use(
    assignRequestId,
    createRequestLogger(`/${HealthRoute.ROOT}`),
    helmet(),
    preventCaching,
  );
  app.enableCors({
    origin: config.corsOrigins,
    credentials: true,
    methods: CORS_METHODS,
    allowedHeaders: CORS_ALLOWED_HEADERS,
    exposedHeaders: CORS_EXPOSED_HEADERS,
    maxAge: CORS_PREFLIGHT_MAX_AGE_SECONDS,
  });
  app.useBodyParser("json", { limit: JSON_BODY_LIMIT, inflate: false });
  app.setGlobalPrefix(API_PREFIX, { exclude: [HealthRoute.ROOT] });
  app.enableShutdownHooks();
  if (config.docsOrigin) serveDocs(app);

  return config;
};
