import {
  ApiOperationType,
  ApiTimestamp,
} from "@docs/decorators/api-fields.decorator";
import { ApiAmount, ApiCurrency } from "@docs/decorators/api-fields.decorator";
import { TransactionDirection } from "@transactions/enums/transaction-direction.enum";
import { ApiId, ApiNextCursor } from "@docs/decorators/api-fields.decorator";
import { TransactionStatus } from "@transactions/enums/transaction-status.enum";
import { MoneyOperation } from "@generated/prisma/enums";
import { ApiProperty } from "@nestjs/swagger";

import type { TransactionSummary } from "@transactions/types/history.types";
import type { LedgerTransaction } from "@transactions/types/history.types";
import type { HistoryItem } from "@transactions/types/history.types";
import type { MoneyReceipt } from "@transactions/types/transactions.types";
import type { Currency } from "@generated/prisma/enums";
import type { Page } from "@common/types/pagination.types";

export class MoneyReceiptDto implements MoneyReceipt {
  @ApiId()
  transactionId: string;

  @ApiAmount("Moved amount in minor units.")
  amountMinor: string;

  @ApiCurrency()
  currency: Currency;

  @ApiProperty({ enum: TransactionStatus, enumName: "TransactionStatus" })
  status: TransactionStatus;
}

class TransactionSummaryDto
  extends MoneyReceiptDto
  implements TransactionSummary
{
  @ApiOperationType()
  type: MoneyOperation;

  @ApiTimestamp()
  createdAt: string;
}

export class HistoryItemDto
  extends TransactionSummaryDto
  implements HistoryItem
{
  @ApiProperty({
    enum: TransactionDirection,
    enumName: "TransactionDirection",
    description: "Seen from the signed-in user's wallet.",
  })
  direction: TransactionDirection;
}

export class LedgerTransactionDto
  extends TransactionSummaryDto
  implements LedgerTransaction
{
  @ApiProperty({
    type: String,
    format: "uuid",
    nullable: true,
    description: "null for a top-up.",
  })
  sourceWalletId: string | null;

  @ApiId()
  destinationWalletId: string;
}

export class HistoryPageDto implements Page<HistoryItem> {
  @ApiProperty({ type: [HistoryItemDto] })
  items: HistoryItemDto[];

  @ApiNextCursor()
  nextCursor: string | null;
}

export class LedgerPageDto implements Page<LedgerTransaction> {
  @ApiProperty({ type: [LedgerTransactionDto] })
  items: LedgerTransactionDto[];

  @ApiNextCursor()
  nextCursor: string | null;
}
