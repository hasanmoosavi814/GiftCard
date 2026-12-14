import type { TRANSACTION_RECORD_SELECT } from "@transactions/utils/history.constants";
import type { TransactionDirection } from "@transactions/enums/transaction-direction.enum";
import type { TransactionStatus } from "@transactions/enums/transaction-status.enum";
import type { MoneyOperation } from "@generated/prisma/enums";
import type { Currency } from "@generated/prisma/enums";
import type { Prisma } from "@generated/prisma/client";

export type TransactionRecord = Prisma.FinancialTransactionGetPayload<{
  select: typeof TRANSACTION_RECORD_SELECT;
}>;

export type TransactionSummary = {
  transactionId: string;
  type: MoneyOperation;
  amountMinor: string;
  currency: Currency;
  status: TransactionStatus;
  createdAt: string;
};

export type HistoryItem = TransactionSummary & {
  direction: TransactionDirection;
};

export type LedgerTransaction = TransactionSummary & {
  sourceWalletId: string | null;
  destinationWalletId: string;
};
