import type { storedOutcomeSchema } from "@transactions/schemas/idempotency.schema";
import type { receiptSchema } from "@transactions/schemas/idempotency.schema";
import type { MoneyOperation } from "@generated/prisma/enums";
import type { SystemAccount } from "@generated/prisma/enums";
import type { Currency } from "@generated/prisma/enums";
import type { Prisma } from "@generated/prisma/client";
import type { z } from "zod";

export type MoneyReceipt = z.infer<typeof receiptSchema>;

export type MoneyOutcome = z.infer<typeof storedOutcomeSchema>;

export type MoneyResult = MoneyOutcome & { isReplay: boolean };

export type MoneyRequest = {
  actorId: string;
  requestId: string;
  idempotencyKey: string;
  operation: MoneyOperation;
  payload: Record<string, string>;
};

export type MoneyWork = (
  transaction: Prisma.TransactionClient,
) => Promise<MoneyOutcome>;

export type TopUpCommand = {
  actorId: string;
  requestId: string;
  amountMinor: string;
  idempotencyKey: string;
};

export type TransferCommand = TopUpCommand & {
  actorEmail: string;
  recipientEmail: string;
};

export type LockedWallet = {
  id: string;
  userId: string;
  balance: bigint;
  currency: Currency;
};

export type TransferWallets = { sender: LockedWallet; recipient: LockedWallet };

export type LedgerLeg = {
  amount: bigint;
  walletId?: string;
  balanceAfter?: bigint;
  systemAccount?: SystemAccount;
};

export type Posting = {
  amount: bigint;
  occurredAt: Date;
  currency: Currency;
  type: MoneyOperation;
  sourceWalletId?: string;
  destinationWalletId: string;
  legs: [LedgerLeg, LedgerLeg];
};

export type DailyTopUps = { occurredAt: Date; total: bigint };
