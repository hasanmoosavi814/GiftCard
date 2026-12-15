import { Module, ValidationPipe } from "@nestjs/common";
import { createValidationError } from "@common/helpers/validation.helper";
import { APP_FILTER, APP_PIPE } from "@nestjs/core";
import { TransactionsModule } from "@transactions";
import { HttpErrorFilter } from "@common/errors/http-error.filter";
import { HealthModule } from "@health";
import { ConfigModule } from "@config/config.module";
import { PrismaModule } from "@database/prisma.module";
import { WalletModule } from "@wallet";
import { AdminModule } from "@admin";
import { AuthModule } from "@auth";

@Module({
  imports: [
    AuthModule,
    AdminModule,
    ConfigModule,
    HealthModule,
    PrismaModule,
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
