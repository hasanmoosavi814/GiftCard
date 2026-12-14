import type { INestApplication } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { PrismaClient } from "@generated/prisma/client";

import { openWallet, topUp, transfer, type WalletOwner } from "./money-client";
import { createOwnerClient } from "./owner-client";
import { startTestApp } from "./test-app";

const OWNER_COUNT = 6;
const OPERATION_COUNT = 150;
const SEED = 20_261_214;
const EXPECTED_STATUSES = [201, 409];

const createRandom = (seed: number) => {
  let state = seed;
  return (limit: number) => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return Math.floor((state / 2_147_483_648) * limit);
  };
};

describe("financial reconciliation", () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  let owners: WalletOwner[];
  let statuses: number[];

  beforeAll(async () => {
    const testApp = await startTestApp();
    app = testApp.app;
    prisma = createOwnerClient();
    owners = await Promise.all(
      Array.from({ length: OWNER_COUNT }, () =>
        openWallet(prisma, testApp.url, "20000"),
      ),
    );

    const random = createRandom(SEED);
    const keys = owners.map(() => [randomUUID(), randomUUID()]);
    const operations = Array.from({ length: OPERATION_COUNT }, () => {
      const from = random(OWNER_COUNT);
      const to = (from + 1 + random(OWNER_COUNT - 1)) % OWNER_COUNT;
      const kind = random(10);
      const amount = String(1 + random(9_000));
      if (kind < 2) return () => topUp(owners[from].client, amount);
      if (kind < 4)
        return () =>
          transfer(
            owners[from].client,
            owners[to].email,
            "750",
            keys[from][kind - 2],
          );
      return () => transfer(owners[from].client, owners[to].email, amount);
    });
    const responses = await Promise.all(
      operations.map((operation) => operation()),
    );
    statuses = responses.map(({ status }) => status);
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  const walletIds = () => owners.map(({ walletId }) => walletId);

  it("answers the mixed load with success, business rejection or throttling only", () => {
    const unexpected = statuses.filter(
      (status) => ![...EXPECTED_STATUSES, 429].includes(status),
    );
    expect(unexpected).toEqual([]);
    for (const status of EXPECTED_STATUSES)
      expect(
        statuses.filter((value) => value === status).length,
      ).toBeGreaterThan(5);
  });

  it("keeps every balance equal to its ledger", async () => {
    for (const walletId of walletIds()) {
      const { balance } = await prisma.wallet.findUniqueOrThrow({
        where: { id: walletId },
      });
      const entries = await prisma.ledgerEntry.findMany({
        where: { walletId },
        orderBy: { createdAt: "asc" },
      });

      let running = 0n;
      for (const { amount } of entries) {
        running += amount;
      }
      expect(running).toBe(balance);
      expect(balance).toBeGreaterThanOrEqual(0n);
      for (const { balanceAfter } of entries)
        expect(balanceAfter).toBeGreaterThanOrEqual(0n);
      expect(entries.at(-1)?.balanceAfter).toBe(balance);
    }
  });

  it("creates money only through issuance and conserves it in transfers", async () => {
    const [{ balances }] = await prisma.$queryRaw<[{ balances: bigint }]>`
      SELECT SUM("balance")::bigint AS "balances"
      FROM "Wallet" WHERE "id" = ANY(${walletIds()}::uuid[])`;
    const [{ issued }] = await prisma.$queryRaw<[{ issued: bigint }]>`
      SELECT -SUM(issuance."amount")::bigint AS "issued"
      FROM "LedgerEntry" issuance
      JOIN "FinancialTransaction" posted ON posted."id" = issuance."transactionId"
      WHERE issuance."systemAccount" = 'DEMO_ISSUANCE'
        AND posted."destinationWalletId" = ANY(${walletIds()}::uuid[])`;
    const [{ transferred }] = await prisma.$queryRaw<[{ transferred: bigint }]>`
      SELECT COALESCE(SUM(entry."amount"), 0)::bigint AS "transferred"
      FROM "LedgerEntry" entry
      JOIN "FinancialTransaction" posted ON posted."id" = entry."transactionId"
      WHERE posted."type" = 'TRANSFER'
        AND entry."walletId" = ANY(${walletIds()}::uuid[])`;

    expect(balances).toBe(issued);
    expect(transferred).toBe(0n);
  });

  it("has one success audit and one key per posted transaction", async () => {
    const [unmatched] = await prisma.$queryRaw<[{ count: bigint }]>`
      SELECT COUNT(*) AS "count"
      FROM "FinancialTransaction" posted
      WHERE posted."destinationWalletId" = ANY(${walletIds()}::uuid[])
        AND (
          (SELECT COUNT(*) FROM "AuditEvent" audit
            WHERE audit."transactionId" = posted."id" AND audit."outcome" = 'SUCCESS') <> 1
          OR (SELECT COUNT(*) FROM "IdempotencyRecord" record
            WHERE record."transactionId" = posted."id" AND record."responseStatus" = 201) <> 1
        )`;
    expect(unmatched.count).toBe(0n);
  });
});
