import { TransactionsController } from "@transactions/controllers/transactions.controller";
import { IdempotencyService } from "@transactions/services/idempotency.service";
import { TransferService } from "@transactions/services/transfer.service";
import { HistoryService } from "@transactions/services/history.service";
import { TopUpService } from "@transactions/services/top-up.service";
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
