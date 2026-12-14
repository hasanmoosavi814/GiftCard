import type { storedOutcomeSchema } from "@transactions/schemas/idempotency.schema";
import type { receiptSchema } from "@transactions/schemas/idempotency.schema";
import type { MoneyOperation } from "@generated/prisma/enums";
import type { Currency } from "@generated/prisma/enums";
import type { Prisma } from "@generated/prisma/client";
import type { z } from "zod";

export type MoneyReceipt = z.infer<typeof receiptSchema>;

export type MoneyOutcome = z.infer<typeof storedOutcomeSchema>;

export type MoneyResult = MoneyOutcome & { isReplay: boolean };

export type MoneyRequest = {
  actorId: string;
  operation: MoneyOperation;
  idempotencyKey: string;
  requestId: string;
  payload: Record<string, string>;
};

export type MoneyWork = (
  transaction: Prisma.TransactionClient,
) => Promise<MoneyOutcome>;

export type TopUpCommand = {
  actorId: string;
  idempotencyKey: string;
  requestId: string;
  amountMinor: string;
};

export type LockedWallet = { id: string; balance: bigint; currency: Currency };

export type DailyTopUps = { occurredAt: Date; total: bigint };
