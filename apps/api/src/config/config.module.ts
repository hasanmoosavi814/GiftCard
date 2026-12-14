import { Module } from "@nestjs/common";
import { ConfigModule as NestConfigModule } from "@nestjs/config";
import { appConfig, jwtConfig } from "./configuration";
import { validateEnv } from "./env.validation";

/**
 * Global configuration module.
 *
 * `.env` files are resolved relative to the app directory, then the repo root,
 * so a single root `.env` can drive both apps during local development.
 */
@Module({
  imports: [
    NestConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath: [".env.local", ".env", "../../.env"],
      load: [appConfig, jwtConfig],
      validate: validateEnv,
    }),
  ],
})
export class ConfigModule {}
