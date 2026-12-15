import { Controller, Get, Module, Post } from "@nestjs/common";
import { createLogger } from "@common/helpers/logger.helper";
import { configureApp } from "@/configure-app";
import { CurrentUser } from "@auth";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "@/modules/app.module";
import { Public } from "@auth";
import { Roles } from "@auth";

import type { LogLevel } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import type { AuthenticatedUser } from "@giftcard/types";

export const SECRET_MARKER = "marker-that-must-never-leak";

@Controller("probe")
class ProbeController {
  @Get("private")
  readPrivate(@CurrentUser() user: AuthenticatedUser) {
    return { actorId: user.id };
  }

  @Post("private")
  writePrivate(@CurrentUser() user: AuthenticatedUser) {
    return { actorId: user.id };
  }

  @Roles("ADMIN")
  @Get("admin")
  readAdmin() {
    return { allowed: true };
  }

  @Public()
  @Get("failure")
  fail() {
    throw new Error(`database password ${SECRET_MARKER}`);
  }
}

@Module({ imports: [AppModule], controllers: [ProbeController] })
class TestAppModule {}

export const startTestApp = async (
  logLevels: LogLevel[] = ["error", "warn"],
) => {
  const app = await NestFactory.create<NestExpressApplication>(TestAppModule, {
    bodyParser: false,
    logger: createLogger(logLevels),
  });
  configureApp(app);
  await app.listen(0, "127.0.0.1");

  return { app, url: await app.getUrl() };
};
