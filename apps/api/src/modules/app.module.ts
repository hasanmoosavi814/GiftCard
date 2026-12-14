import { Module, ValidationPipe } from "@nestjs/common";
import { APP_FILTER, APP_PIPE } from "@nestjs/core";
import { createValidationError } from "@common/helpers/validation.helper";
import { HttpErrorFilter } from "@common/errors/http-error.filter";
import { HealthModule } from "@health";
import { ConfigModule } from "@config/config.module";
import { PrismaModule } from "@database/prisma.module";
import { AuthModule } from "@auth";
import { TransactionsModule } from "@transactions";
import { WalletModule } from "@wallet";

@Module({
  imports: [
    ConfigModule,
    PrismaModule,
    AuthModule,
    HealthModule,
    WalletModule,
    TransactionsModule,
  ],
  providers: [
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
        validationError: { target: false, value: false },
        exceptionFactory: createValidationError,
      }),
    },
    { provide: APP_FILTER, useClass: HttpErrorFilter },
  ],
})
export class AppModule {}
