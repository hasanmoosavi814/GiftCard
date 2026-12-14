import { TransactionsLogMessage } from "@transactions/enums/transactions-log-message.enum";
import { serializeMinorUnits } from "@common/helpers/minor-units.helper";
import { TransactionStatus } from "@transactions/enums/transaction-status.enum";
import { OperationOutcome } from "@transactions/enums/operation-outcome.enum";
import { MAX_MINOR_UNITS } from "@common/utils/money.constants";

import type { LockedWallet } from "@transactions/types/transactions.types";
import type { MoneyOutcome } from "@transactions/types/transactions.types";
import type { LedgerLeg } from "@transactions/types/transactions.types";
import type { Posting } from "@transactions/types/transactions.types";
import type { Prisma } from "@generated/prisma/client";

const requireUpdatedWallet = ({ count }: Prisma.BatchPayload): void => {
  if (count !== 1)
    throw new Error(TransactionsLogMessage.BALANCE_UPDATE_REFUSED);
};

export const debitWallet = async (
  transaction: Prisma.TransactionClient,
  { id, balance }: LockedWallet,
  amount: bigint,
): Promise<LedgerLeg> => {
  requireUpdatedWallet(
    await transaction.wallet.updateMany({
      where: { id, balance: { gte: amount } },
      data: { balance: { decrement: amount } },
    }),
  );
  return { walletId: id, amount: -amount, balanceAfter: balance - amount };
};

export const creditWallet = async (
  transaction: Prisma.TransactionClient,
  { id, balance }: LockedWallet,
  amount: bigint,
): Promise<LedgerLeg> => {
  requireUpdatedWallet(
    await transaction.wallet.updateMany({
      where: { id, balance: { lte: MAX_MINOR_UNITS - amount } },
      data: { balance: { increment: amount } },
    }),
  );
  return { walletId: id, amount, balanceAfter: balance + amount };
};

export const postTransaction = async (
  transaction: Prisma.TransactionClient,
  { legs, occurredAt, ...details }: Posting,
): Promise<MoneyOutcome> => {
  const { id } = await transaction.financialTransaction.create({
    data: {
      ...details,
      createdAt: occurredAt,
      ledgerEntries: {
        create: legs.map((leg) => ({ ...leg, createdAt: occurredAt })),
      },
    },
    select: { id: true },
  });

  return {
    outcome: OperationOutcome.COMPLETED,
    receipt: {
      transactionId: id,
      amountMinor: serializeMinorUnits(details.amount),
      currency: details.currency,
      status: TransactionStatus.COMPLETED,
    },
  };
};
