import { Module, ValidationPipe } from "@nestjs/common";
import { HealthModule } from "@/modules/health/health.module";
import { ConfigModule } from "@/config/config.module";
import { PrismaModule } from "@/prisma/prisma.module";
import { APP_PIPE } from "@nestjs/core";

@Module({
  imports: [ConfigModule, PrismaModule, HealthModule],
  providers: [
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
        validationError: { target: false, value: false },
      }),
    },
  ],
})
export class AppModule {}
