import { MoneyOperation } from "@generated/prisma/enums";

import type { DailyTopUps } from "@transactions/types/transactions.types";
import type { LockedWallet } from "@transactions/types/transactions.types";
import type { Prisma } from "@generated/prisma/client";

export const lockOwnWallet = async (
  transaction: Prisma.TransactionClient,
  userId: string,
): Promise<LockedWallet | undefined> => {
  const [wallet] = await transaction.$queryRaw<LockedWallet[]>`
    SELECT "id", "balance", "currency"
    FROM "Wallet"
    WHERE "userId" = ${userId}::uuid
    FOR UPDATE`;
  return wallet;
};

export const sumTodaysTopUps = async (
  transaction: Prisma.TransactionClient,
  walletId: string,
): Promise<DailyTopUps> => {
  const [today] = await transaction.$queryRaw<[DailyTopUps]>`
    WITH "clock" AS MATERIALIZED (SELECT clock_timestamp() AS "occurredAt")
    SELECT
      "clock"."occurredAt",
      (
        SELECT COALESCE(SUM("amount"), 0)::bigint
        FROM "FinancialTransaction"
        WHERE "destinationWalletId" = ${walletId}::uuid
          AND "type" = ${MoneyOperation.TOP_UP}::"MoneyOperation"
          AND "createdAt" >= date_trunc('day', "clock"."occurredAt", 'UTC')
      ) AS "total"
    FROM "clock"`;
  return today;
};
