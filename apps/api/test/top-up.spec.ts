import type { INestApplication } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { MAX_MINOR_UNITS } from "@common/utils/money.constants";
import { PrismaService } from "@database/prisma.service";

import { type BrowserClient, registerClient } from "./browser-client";
import { postTopUp } from "./fixtures";
import { startTestApp } from "./test-app";

const IDENTICAL_REQUESTS = 20;

const topUp = (
  client: BrowserClient,
  amountMinor: unknown,
  key: string = randomUUID(),
) => client.post("/wallet/topups", { amountMinor }, { "Idempotency-Key": key });

describe("wallet and demo top-up", () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let url: string;

  beforeAll(async () => {
    ({ app, url } = await startTestApp());
    prisma = app.get(PrismaService);
  });

  afterAll(() => app.close());

  const openWallet = async () => {
    const { client, userId } = await registerClient(url);
    const wallet = await prisma.wallet.findUniqueOrThrow({ where: { userId } });
    return { client, userId, walletId: wallet.id };
  };

  const readMoneyState = async (userId: string, walletId: string) => {
    const [wallet, transactions, ledger, keys, audits] = await Promise.all([
      prisma.wallet.findUniqueOrThrow({ where: { id: walletId } }),
      prisma.financialTransaction.count({
        where: { destinationWalletId: walletId },
      }),
      prisma.ledgerEntry.aggregate({
        where: { walletId },
        _sum: { amount: true },
      }),
      prisma.idempotencyRecord.count({ where: { actorId: userId } }),
      prisma.auditEvent.groupBy({
        by: ["outcome"],
        where: { actorId: userId },
        _count: true,
      }),
    ]);
    return {
      balance: wallet.balance,
      transactions,
      ledger: ledger._sum.amount ?? 0n,
      keys,
      audits: Object.fromEntries(
        audits.map(({ outcome, _count }) => [outcome, _count]),
      ),
    };
  };

  it("credits an empty wallet and posts two balanced legs", async () => {
    const { client, userId, walletId } = await openWallet();
    expect((await client.get("/wallet")).json).toEqual({
      balanceMinor: "0",
      currency: "DEMO",
    });

    const response = await topUp(client, "10000");
    expect(response.status).toBe(201);
    expect(response.json).toEqual({
      transactionId: expect.any(String) as string,
      amountMinor: "10000",
      currency: "DEMO",
      status: "COMPLETED",
    });
    expect(response.headers.get("Idempotency-Replayed")).toBeNull();
    expect((await client.get("/wallet")).json).toMatchObject({
      balanceMinor: "10000",
    });

    const legs = await prisma.ledgerEntry.findMany({
      where: { transactionId: String(response.json.transactionId) },
      orderBy: { amount: "asc" },
    });
    expect(legs).toMatchObject([
      {
        walletId: null,
        systemAccount: "DEMO_ISSUANCE",
        amount: -10000n,
        balanceAfter: null,
      },
      { walletId, systemAccount: null, amount: 10000n, balanceAfter: 10000n },
    ]);
    expect(await readMoneyState(userId, walletId)).toEqual({
      balance: 10000n,
      transactions: 1,
      ledger: 10000n,
      keys: 1,
      audits: { SUCCESS: 1 },
    });
  });

  it("applies concurrent identical requests exactly once", async () => {
    const { client, userId, walletId } = await openWallet();
    const key = randomUUID();
    const responses = await Promise.all(
      Array.from({ length: IDENTICAL_REQUESTS }, () =>
        topUp(client, "2500", key),
      ),
    );

    expect(new Set(responses.map(({ status }) => status))).toEqual(
      new Set([201]),
    );
    expect(new Set(responses.map(({ text }) => text)).size).toBe(1);
    expect(
      responses.filter(
        ({ headers }) => headers.get("Idempotency-Replayed") === "true",
      ),
    ).toHaveLength(IDENTICAL_REQUESTS - 1);
    expect(await readMoneyState(userId, walletId)).toEqual({
      balance: 2500n,
      transactions: 1,
      ledger: 2500n,
      keys: 1,
      audits: { SUCCESS: 1 },
    });

    const changed = await topUp(client, "2501", key);
    expect(changed.status).toBe(409);
    expect(changed.json.code).toBe("IDEMPOTENCY_CONFLICT");
    const upperCased = await topUp(client, "2500", key.toUpperCase());
    expect(upperCased.text).toBe(responses[0].text);
  });

  it("keeps the same key independent between users", async () => {
    const first = await openWallet();
    const second = await openWallet();
    const key = randomUUID();

    const responses = await Promise.all([
      topUp(first.client, "100", key),
      topUp(second.client, "300", key),
    ]);
    expect(responses.map(({ status }) => status)).toEqual([201, 201]);
    expect((await first.client.get("/wallet")).json.balanceMinor).toBe("100");
    expect((await second.client.get("/wallet")).json.balanceMinor).toBe("300");
  });

  it("rejects invalid amounts and keys without any effect", async () => {
    const { client, userId, walletId } = await openWallet();
    for (const amount of [
      "0",
      "-1",
      "1.5",
      "1e3",
      "",
      "01",
      "1000000000001",
      100,
      null,
      undefined,
    ]) {
      const response = await topUp(client, amount);
      expect(response.status).toBe(400);
      expect(response.json.code).toBe("INVALID_AMOUNT");
    }
    for (const key of ["", "not-a-uuid"]) {
      const response = await topUp(client, "100", key);
      expect(response.status).toBe(400);
      expect(response.json.code).toBe("IDEMPOTENCY_KEY_REQUIRED");
    }
    const injected = await client.post(
      "/wallet/topups",
      { amountMinor: "100", userId: randomUUID() },
      { "Idempotency-Key": randomUUID() },
    );
    expect(injected.status).toBe(400);
    expect(injected.json.code).toBe("VALIDATION_ERROR");

    expect(await readMoneyState(userId, walletId)).toEqual({
      balance: 0n,
      transactions: 0,
      ledger: 0n,
      keys: 0,
      audits: {},
    });
  });

  it("requires a signed-in user and refuses administrators", async () => {
    const { client, userId } = await openWallet();
    const anonymous = client.clone();
    anonymous.cookies.delete("access_token");
    expect((await anonymous.get("/wallet")).status).toBe(401);
    expect((await topUp(anonymous, "100")).status).toBe(401);

    await prisma.user.update({
      where: { id: userId },
      data: { role: "ADMIN" },
    });
    expect((await client.get("/wallet")).status).toBe(403);
    expect((await topUp(client, "100")).status).toBe(403);
  });

  describe("limits", () => {
    it("accepts the request maximum and persists a larger one as rejected", async () => {
      const { client, userId, walletId } = await openWallet();
      const key = randomUUID();

      expect((await topUp(client, "100000")).status).toBe(201);
      const rejected = await topUp(client, "100001", key);
      expect(rejected.status).toBe(409);
      expect(rejected.json.code).toBe("LIMIT_EXCEEDED");
      const replayed = await topUp(client, "100001", key);
      expect(replayed.json.code).toBe("LIMIT_EXCEEDED");
      expect(replayed.headers.get("Idempotency-Replayed")).toBe("true");

      expect(await readMoneyState(userId, walletId)).toEqual({
        balance: 100000n,
        transactions: 1,
        ledger: 100000n,
        keys: 2,
        audits: { SUCCESS: 1, REJECTED: 1 },
      });
    });

    it("holds the daily limit under concurrent distinct requests", async () => {
      const { client, userId, walletId } = await openWallet();
      const responses = await Promise.all(
        Array.from({ length: 8 }, () => topUp(client, "100000")),
      );

      const statuses = responses.map(({ status }) => status);
      expect(statuses.filter((status) => status === 201)).toHaveLength(5);
      expect(statuses.filter((status) => status === 409)).toHaveLength(3);
      expect((await topUp(client, "1")).json.code).toBe("LIMIT_EXCEEDED");
      expect(await readMoneyState(userId, walletId)).toMatchObject({
        balance: 500000n,
        transactions: 5,
        ledger: 500000n,
      });
    });

    it("counts only the current UTC day", async () => {
      const { client, walletId } = await openWallet();
      const startOfToday = new Date();
      startOfToday.setUTCHours(0, 0, 0, 0);

      const yesterday = new Date(startOfToday.getTime() - 1);
      await postTopUp(prisma, walletId, 500000n, yesterday);
      expect((await topUp(client, "100000")).status).toBe(201);
      await postTopUp(prisma, walletId, 400000n, startOfToday);
      expect((await topUp(client, "1")).status).toBe(409);
    });

    it("holds the balance cap under concurrent distinct requests", async () => {
      const { client, walletId } = await openWallet();
      await prisma.wallet.update({
        where: { id: walletId },
        data: { balance: MAX_MINOR_UNITS - 250n },
      });
      const responses = await Promise.all(
        Array.from({ length: 5 }, () => topUp(client, "100")),
      );

      expect(responses.filter(({ status }) => status === 201)).toHaveLength(2);
      expect((await topUp(client, "50")).status).toBe(201);
      expect((await client.get("/wallet")).json.balanceMinor).toBe(
        "1000000000000",
      );
    });
  });

  describe("failure and recovery", () => {
    it("rolls everything back and lets the same key succeed later", async () => {
      const { client, userId, walletId } = await openWallet();
      const key = randomUUID();
      await prisma.$executeRawUnsafe(
        `CREATE FUNCTION fail_ledger_for_test() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW."walletId" = '${walletId}' THEN RAISE EXCEPTION 'injected ledger failure'; END IF; RETURN NEW; END; $$`,
      );
      await prisma.$executeRaw`CREATE TRIGGER fail_ledger_for_test BEFORE INSERT ON "LedgerEntry" FOR EACH ROW EXECUTE FUNCTION fail_ledger_for_test()`;

      const failed = await topUp(client, "700", key);
      await prisma.$executeRaw`DROP FUNCTION fail_ledger_for_test() CASCADE`;
      expect(failed.status).toBe(500);
      expect(failed.json.code).toBe("INTERNAL_SERVER_ERROR");
      expect(await readMoneyState(userId, walletId)).toEqual({
        balance: 0n,
        transactions: 0,
        ledger: 0n,
        keys: 0,
        audits: {},
      });

      expect((await topUp(client, "700", key)).status).toBe(201);
      expect(await readMoneyState(userId, walletId)).toMatchObject({
        balance: 700n,
        transactions: 1,
        keys: 1,
      });
    });

    it("answers RETRY_LATER while the wallet stays locked", async () => {
      const { client, userId, walletId } = await openWallet();
      const key = randomUUID();

      const blocked = await prisma.$transaction(
        async (transaction) => {
          await transaction.$queryRaw`SELECT "id" FROM "Wallet" WHERE "id" = ${walletId}::uuid FOR UPDATE`;
          return topUp(client, "900", key);
        },
        { timeout: 15_000 },
      );
      expect(blocked.status).toBe(503);
      expect(blocked.json.code).toBe("RETRY_LATER");
      expect(await readMoneyState(userId, walletId)).toMatchObject({
        balance: 0n,
        keys: 0,
      });

      expect((await topUp(client, "900", key)).status).toBe(201);
    });

    it("replays the stored result after a restart", async () => {
      const { client, userId, walletId } = await openWallet();
      const key = randomUUID();
      const original = await topUp(client, "1200", key);

      const restarted = await startTestApp();
      const reconnected = client.clone(restarted.url);
      const replayed = await topUp(reconnected, "1200", key);
      await restarted.app.close();

      expect(replayed.status).toBe(201);
      expect(replayed.text).toBe(original.text);
      expect(replayed.headers.get("Idempotency-Replayed")).toBe("true");
      expect(await readMoneyState(userId, walletId)).toMatchObject({
        balance: 1200n,
        transactions: 1,
      });
    });

    it("moves no money unless the demo flag is on", async () => {
      const { client, userId, walletId } = await openWallet();
      process.env.DEMO_TOP_UP_ENABLED = "false";
      const disabled = await startTestApp();
      process.env.DEMO_TOP_UP_ENABLED = "true";

      const response = await topUp(client.clone(disabled.url), "100");
      await disabled.app.close();
      expect(response.status).toBe(403);
      expect(response.json.code).toBe("DEMO_DISABLED");
      expect(await readMoneyState(userId, walletId)).toMatchObject({
        balance: 0n,
        keys: 0,
      });
    });
  });

  it("reconciles every posted transaction to zero", async () => {
    const [totals] = await prisma.$queryRaw<
      [{ net: bigint; unbalanced: bigint }]
    >`
      SELECT COALESCE(SUM("net"), 0)::bigint AS "net",
        COUNT(*) FILTER (WHERE "net" <> 0 OR "legs" <> 2) AS "unbalanced"
      FROM (
        SELECT SUM("amount") AS "net", COUNT(*) AS "legs"
        FROM "LedgerEntry" GROUP BY "transactionId"
      ) AS "perTransaction"`;
    expect(totals).toEqual({ net: 0n, unbalanced: 0n });
  });
});
