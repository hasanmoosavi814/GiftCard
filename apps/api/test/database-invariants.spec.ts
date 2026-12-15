import { randomUUID } from "node:crypto";

import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";

import { MAX_MINOR_UNITS } from "@common/utils/money.constants";
import type { PrismaClient } from "@generated/prisma/client";

import { createWallet, postTopUp } from "./fixtures";
import { createOwnerClient } from "./owner-client";
import { runPrismaCli } from "./prisma-cli";

const REQUEST_HASH = "a".repeat(64);

describe("database foundation", () => {
  let prisma: PrismaClient;

  beforeAll(async () => {
    prisma = createOwnerClient();
    await prisma.$connect();
  });

  afterAll(() => prisma.$disconnect());

  const insertUser = (email: string) =>
    prisma.$executeRaw`INSERT INTO "User" ("id", "email", "passwordHash", "updatedAt") VALUES (${randomUUID()}::uuid, ${email}, 'x', now())`;

  const insertWallet = (userId: string, balance = 0n) =>
    prisma.$executeRaw`INSERT INTO "Wallet" ("id", "userId", "balance", "updatedAt") VALUES (${randomUUID()}::uuid, ${userId}::uuid, ${balance}, now())`;

  const insertTopUp = async (destinationWalletId: string, amount: bigint) => {
    const id = randomUUID();
    await prisma.$executeRaw`INSERT INTO "FinancialTransaction" ("id", "type", "destinationWalletId", "amount") VALUES (${id}::uuid, 'TOP_UP', ${destinationWalletId}::uuid, ${amount})`;
    return id;
  };

  const insertTransfer = (source: string | null, destination: string) =>
    prisma.$executeRaw`INSERT INTO "FinancialTransaction" ("id", "type", "sourceWalletId", "destinationWalletId", "amount") VALUES (${randomUUID()}::uuid, 'TRANSFER', ${source}::uuid, ${destination}::uuid, 1)`;

  const insertLedgerEntry = (
    transactionId: string,
    walletId: string,
    amount: bigint,
    balanceAfter: bigint,
  ) =>
    prisma.$executeRaw`INSERT INTO "LedgerEntry" ("id", "transactionId", "walletId", "amount", "balanceAfter") VALUES (${randomUUID()}::uuid, ${transactionId}::uuid, ${walletId}::uuid, ${amount}, ${balanceAfter})`;

  describe("migrations", () => {
    it("has nothing left to apply when deploy runs again", () => {
      const { status, output } = runPrismaCli(inject("databaseUrl"), [
        "migrate",
        "deploy",
      ]);
      expect(output).toContain("No pending migrations to apply");
      expect(status).toBe(0);
    });

    it("matches schema.prisma without drift", () => {
      const { status, output } = runPrismaCli(inject("databaseUrl"), [
        "migrate",
        "diff",
        "--from-config-datasource",
        "--to-schema",
        "prisma/schema.prisma",
        "--exit-code",
      ]);
      expect(status, output).toBe(0);
    });
  });

  describe("accounts", () => {
    it("rejects a duplicate email", async () => {
      const { email } = await createWallet(prisma);
      await expect(insertUser(email)).rejects.toThrow("23505");
    });

    it.each(["Upper@example.test", " space@example.test", "tab\t@x.test", ""])(
      "rejects the non-normalized email %j",
      async (email) => {
        await expect(insertUser(email)).rejects.toThrow(
          "User_email_normalized_check",
        );
      },
    );

    it("rejects a second wallet for the same user", async () => {
      const { userId } = await createWallet(prisma);
      await expect(insertWallet(userId)).rejects.toThrow("23505");
    });

    it("rejects a wallet for an unknown user", async () => {
      await expect(insertWallet(randomUUID())).rejects.toThrow("23503");
    });

    it("keeps a user who owns a wallet", async () => {
      const { userId } = await createWallet(prisma);
      await expect(
        prisma.$executeRaw`DELETE FROM "User" WHERE "id" = ${userId}::uuid`,
      ).rejects.toThrow("Wallet_userId_fkey");
    });
  });

  describe("amounts", () => {
    it("rejects a negative balance and one above the maximum", async () => {
      const { walletId } = await createWallet(prisma);
      for (const balance of [-1n, MAX_MINOR_UNITS + 1n])
        await expect(
          prisma.$executeRaw`UPDATE "Wallet" SET "balance" = ${balance} WHERE "id" = ${walletId}::uuid`,
        ).rejects.toThrow("Wallet_balance_range_check");
    });

    it("round-trips the maximum amount exactly", async () => {
      const { walletId } = await createWallet(prisma, MAX_MINOR_UNITS);
      const { id: transactionId } = await postTopUp(
        prisma,
        walletId,
        MAX_MINOR_UNITS,
      );

      const wallet = await prisma.wallet.findUniqueOrThrow({
        where: { id: walletId },
      });
      const transaction = await prisma.financialTransaction.findUniqueOrThrow({
        where: { id: transactionId },
      });
      const [stored] = await prisma.$queryRaw<
        { amount: string }[]
      >`SELECT "amount"::text AS "amount" FROM "FinancialTransaction" WHERE "id" = ${transactionId}::uuid`;

      expect(wallet.balance).toBe(MAX_MINOR_UNITS);
      expect(wallet.currency).toBe("DEMO");
      expect(transaction.amount).toBe(MAX_MINOR_UNITS);
      expect(stored.amount).toBe("1000000000000");
    });

    it("rejects zero, negative and oversized transactions", async () => {
      const { walletId } = await createWallet(prisma);
      for (const amount of [0n, -1n, MAX_MINOR_UNITS + 1n])
        await expect(insertTopUp(walletId, amount)).rejects.toThrow(
          "FinancialTransaction_amount_range_check",
        );
    });
  });

  describe("transactions and ledger", () => {
    const postTransfer = (
      source: string,
      destination: string,
      legs: [bigint, bigint] = [-5n, 5n],
    ) =>
      prisma.financialTransaction.create({
        data: {
          type: "TRANSFER",
          sourceWalletId: source,
          destinationWalletId: destination,
          amount: 5n,
          ledgerEntries: {
            create: [
              { walletId: source, amount: legs[0], balanceAfter: 0n },
              { walletId: destination, amount: legs[1], balanceAfter: 5n },
            ],
          },
        },
        select: { id: true },
      });

    it("accepts a balanced transfer between two wallets only", async () => {
      const source = await createWallet(prisma);
      const destination = await createWallet(prisma);

      await expect(
        postTransfer(source.walletId, destination.walletId),
      ).resolves.toHaveProperty("id");
      for (const invalidSource of [null, destination.walletId])
        await expect(
          insertTransfer(invalidSource, destination.walletId),
        ).rejects.toThrow("FinancialTransaction_wallets_match_type_check");
      await expect(
        insertTransfer(source.walletId, randomUUID()),
      ).rejects.toThrow("23503");
    });

    it("refuses to commit missing, unequal, reversed or extra legs", async () => {
      const source = await createWallet(prisma);
      const destination = await createWallet(prisma);
      const unbalanced = "does not have two balanced ledger entries";

      await expect(insertTopUp(source.walletId, 5n)).rejects.toThrow(
        unbalanced,
      );
      for (const legs of [
        [-4n, 5n],
        [5n, -5n],
      ] as Array<[bigint, bigint]>)
        await expect(
          postTransfer(source.walletId, destination.walletId, legs),
        ).rejects.toThrow(unbalanced);

      const posted = await postTopUp(prisma, source.walletId, 5n);
      await expect(
        insertLedgerEntry(posted.id, destination.walletId, 5n, 5n),
      ).rejects.toThrow(unbalanced);
    });

    it("allows one ledger leg per account and transaction", async () => {
      const { walletId } = await createWallet(prisma);
      const { id } = await postTopUp(prisma, walletId, 5n);

      await expect(insertLedgerEntry(id, walletId, 5n, 10n)).rejects.toThrow(
        "23505",
      );
      await expect(
        prisma.ledgerEntry.create({
          data: {
            transactionId: id,
            systemAccount: "DEMO_ISSUANCE",
            amount: -5n,
          },
        }),
      ).rejects.toThrow("Unique constraint");
    });

    it("rejects invalid legs and unknown parents", async () => {
      const { walletId } = await createWallet(prisma);
      const { id: transactionId } = await postTopUp(prisma, walletId, 5n);
      const other = await createWallet(prisma);

      await expect(
        insertLedgerEntry(transactionId, other.walletId, 0n, 0n),
      ).rejects.toThrow("LedgerEntry_amount_range_check");
      await expect(
        insertLedgerEntry(transactionId, other.walletId, -5n, -5n),
      ).rejects.toThrow("LedgerEntry_balanceAfter_range_check");
      await expect(
        insertLedgerEntry(randomUUID(), walletId, 5n, 5n),
      ).rejects.toThrow("23503");
      for (const data of [
        { amount: 5n },
        {
          amount: 5n,
          balanceAfter: 5n,
          walletId: other.walletId,
          systemAccount: "DEMO_ISSUANCE" as const,
        },
      ])
        await expect(
          prisma.ledgerEntry.create({ data: { transactionId, ...data } }),
        ).rejects.toThrow("LedgerEntry_single_account_check");
      await expect(
        prisma.ledgerEntry.create({
          data: { transactionId, amount: 5n, walletId: other.walletId },
        }),
      ).rejects.toThrow("LedgerEntry_wallet_balance_check");
    });
  });

  describe("retention", () => {
    it("keeps transactions, ledger entries and audit events append-only", async () => {
      const { userId, walletId } = await createWallet(prisma);
      const { id: transactionId } = await postTopUp(prisma, walletId, 5n);
      await prisma.auditEvent.create({
        data: {
          actorId: userId,
          operation: "TOP_UP",
          outcome: "SUCCESS",
          transactionId,
          requestId: randomUUID(),
        },
      });

      for (const table of ["FinancialTransaction", "LedgerEntry", "AuditEvent"])
        for (const statement of [
          `UPDATE "${table}" SET "createdAt" = now()`,
          `DELETE FROM "${table}"`,
          `TRUNCATE "${table}" CASCADE`,
        ])
          await expect(prisma.$executeRawUnsafe(statement)).rejects.toThrow(
            "is not allowed",
          );
      expect(await prisma.ledgerEntry.count({ where: { transactionId } })).toBe(
        2,
      );
    });

    it("binds a replay key once per actor and operation and keeps it", async () => {
      const { userId } = await createWallet(prisma);
      const other = await createWallet(prisma);
      const claimKey = (actorId: string) =>
        prisma.idempotencyRecord.create({
          data: {
            actorId,
            operation: "TRANSFER",
            key: "retry-1",
            requestHash: REQUEST_HASH,
          },
        });

      const claims = await Promise.allSettled([
        claimKey(userId),
        claimKey(userId),
        claimKey(userId),
      ]);
      expect(
        claims.filter(({ status }) => status === "fulfilled"),
      ).toHaveLength(1);
      const record = await claimKey(other.userId);

      await expect(
        prisma.idempotencyRecord.update({
          where: { id: record.id },
          data: { responseStatus: 201, responseBody: { id: "t" } },
        }),
      ).resolves.toMatchObject({ responseStatus: 201 });
      await expect(
        prisma.idempotencyRecord.delete({ where: { id: record.id } }),
      ).rejects.toThrow("is not allowed");
    });
  });
});
