import { TransactionsController } from "@transactions/transactions.controller";
import { IdempotencyService } from "@transactions/idempotency.service";
import { TransferService } from "@transactions/transfer.service";
import { HistoryService } from "@transactions/history.service";
import { TopUpService } from "@transactions/top-up.service";
import { Module } from "@nestjs/common";

@Module({
  controllers: [TransactionsController],
  providers: [
    IdempotencyService,
    TopUpService,
    TransferService,
    HistoryService,
  ],
  exports: [HistoryService],
})
export class TransactionsModule {}
