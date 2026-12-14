import { TransactionDirection } from "@transactions/enums/transaction-direction.enum";
import { serializeMinorUnits } from "@common/helpers/minor-units.helper";
import { TransactionStatus } from "@transactions/enums/transaction-status.enum";
import { readPageQuery } from "@common/helpers/pagination.helper";

import type { TransactionQueryDto } from "@transactions/dto/transaction-query.dto";
import type { TransactionSummary } from "@transactions/types/history.types";
import type { TransactionRecord } from "@transactions/types/history.types";
import type { LedgerTransaction } from "@transactions/types/history.types";
import type { HistoryItem } from "@transactions/types/history.types";
import type { Prisma } from "@generated/prisma/client";

export const selectTransactions = (
  query: TransactionQueryDto,
): { limit: number; where: Prisma.FinancialTransactionWhereInput } => {
  const { limit, createdAt, after } = readPageQuery(query);
  return { limit, where: { type: query.type, createdAt, AND: [after] } };
};

const summarize = (record: TransactionRecord): TransactionSummary => ({
  transactionId: record.id,
  type: record.type,
  amountMinor: serializeMinorUnits(record.amount),
  currency: record.currency,
  status: TransactionStatus.COMPLETED,
  createdAt: record.createdAt.toISOString(),
});

export const presentOwnTransaction =
  (walletId: string) =>
  (record: TransactionRecord): HistoryItem => ({
    ...summarize(record),
    direction:
      record.sourceWalletId === walletId
        ? TransactionDirection.OUTGOING
        : TransactionDirection.INCOMING,
  });

export const presentLedgerTransaction = (
  record: TransactionRecord,
): LedgerTransaction => ({
  ...summarize(record),
  sourceWalletId: record.sourceWalletId,
  destinationWalletId: record.destinationWalletId,
});
