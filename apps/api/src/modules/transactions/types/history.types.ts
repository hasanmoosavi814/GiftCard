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
  createdAt: string;
  currency: Currency;
  amountMinor: string;
  type: MoneyOperation;
  transactionId: string;
  status: TransactionStatus;
};

export type HistoryItem = TransactionSummary & {
  direction: TransactionDirection;
};

export type LedgerTransaction = TransactionSummary & {
  destinationWalletId: string;
  sourceWalletId: string | null;
};
