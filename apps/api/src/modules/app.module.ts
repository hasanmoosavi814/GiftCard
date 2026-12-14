import { Module, ValidationPipe } from "@nestjs/common";
import { APP_FILTER, APP_PIPE } from "@nestjs/core";
import { HttpErrorFilter } from "@common/errors/http-error.filter";
import { HealthModule } from "@health";
import { ConfigModule } from "@config/config.module";
import { PrismaModule } from "@database/prisma.module";
import { AuthModule } from "@auth";
import { ErrorCode } from "@common/enums/error-code.enum";
import { AppError } from "@common/errors/app.error";

@Module({
  imports: [ConfigModule, PrismaModule, AuthModule, HealthModule],
  providers: [
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
        validationError: { target: false, value: false },
        exceptionFactory: () => new AppError(ErrorCode.VALIDATION_ERROR),
      }),
    },
    { provide: APP_FILTER, useClass: HttpErrorFilter },
  ],
})
export class AppModule {}
