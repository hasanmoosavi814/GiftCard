import { ConfigModule as NestConfigModule } from "@nestjs/config";
import { validateEnv } from "@config/helpers/validate-env.helper";
import { appConfig } from "@config/app.config";
import { jwtConfig } from "@config/jwt.config";
import { Module } from "@nestjs/common";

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
