import { createLogger } from "@common/helpers/logger.helper";
import { configureApp } from "@/configure-app";
import { LISTEN_HOST } from "@common/utils/http.constants";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "@/modules/app.module";
import { Logger } from "@nestjs/common";

import type { NestExpressApplication } from "@nestjs/platform-express";

import "reflect-metadata";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
    logger: createLogger(),
  });
  const { port, corsOrigins, isProduction } = configureApp(app);

  await app.listen(port, LISTEN_HOST);

  const logger = new Logger("Bootstrap");
  logger.log(`API listening on http://localhost:${port}`);
  logger.log(`Environment: ${isProduction ? "production" : "development"}`);
  logger.log(`CORS origins: ${corsOrigins.join(", ")}`);
}

void bootstrap();
