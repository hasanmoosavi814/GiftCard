import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./modules/app.module";
import { Logger } from "@nestjs/common";

import type { AppConfig } from "./config/configuration";

import "reflect-metadata";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    logger: ["error", "warn", "log"],
  });

  const configService = app.get(ConfigService);
  const { port, corsOrigins, isProduction } =
    configService.getOrThrow<AppConfig>("app");

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Request-Id",
      "Idempotency-Key",
    ],
    maxAge: 86400,
  });

  app.enableShutdownHooks();

  await app.listen(port, "0.0.0.0");

  const logger = new Logger("Bootstrap");
  logger.log(`API listening on http://localhost:${port}`);
  logger.log(`Environment: ${isProduction ? "production" : "development"}`);
  logger.log(`CORS origins: ${corsOrigins.join(", ")}`);
}

void bootstrap();
