import { MoneyOperation, UserStatus } from "@generated/prisma/enums";

import type { DailyTopUps } from "@transactions/types/transactions.types";
import type { LockedWallet } from "@transactions/types/transactions.types";
import type { Prisma } from "@generated/prisma/client";

export const lockWallets = async (
  transaction: Prisma.TransactionClient,
  userIds: string[],
): Promise<LockedWallet[]> => {
  const wallets = await transaction.$queryRaw<LockedWallet[]>`
    SELECT "id", "userId", "balance", "currency"
    FROM "Wallet"
    WHERE "userId" = ANY(${userIds}::uuid[])
    ORDER BY "id"
    FOR UPDATE`;
  const activeUsers = await transaction.$queryRaw<
    Array<Pick<LockedWallet, "userId">>
  >`
    SELECT "id" AS "userId"
    FROM "User"
    WHERE "id" = ANY(${wallets.map(({ userId }) => userId)}::uuid[])
      AND "status" = ${UserStatus.ACTIVE}::"UserStatus"
    ORDER BY "id"
    FOR SHARE`;
  const activeIds = new Set(activeUsers.map(({ userId }) => userId));
  return wallets.filter(({ userId }) => activeIds.has(userId));
};

export const readDatabaseTime = async (
  transaction: Prisma.TransactionClient,
): Promise<Date> => {
  const [{ occurredAt }] = await transaction.$queryRaw<
    [{ occurredAt: Date }]
  >`SELECT clock_timestamp() AS "occurredAt"`;
  return occurredAt;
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
