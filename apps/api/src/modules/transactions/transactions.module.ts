import { TransactionsController } from "@transactions/transactions.controller";
import { IdempotencyService } from "@transactions/idempotency.service";
import { TopUpService } from "@transactions/top-up.service";
import { Module } from "@nestjs/common";

@Module({
  controllers: [TransactionsController],
  providers: [IdempotencyService, TopUpService],
})
export class TransactionsModule {}
