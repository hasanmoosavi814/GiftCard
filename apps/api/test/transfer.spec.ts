import type { INestApplication } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { MAX_MINOR_UNITS } from "@common/utils/money.constants";
import type { PrismaClient } from "@generated/prisma/client";

import { uniqueEmail } from "./browser-client";
import {
  openWallet as openWalletFor,
  topUp,
  transfer,
  type WalletOwner,
} from "./money-client";
import { createOwnerClient } from "./owner-client";
import { startTestApp } from "./test-app";

const IDENTICAL_REQUESTS = 20;
const TRANSFERS_PER_DIRECTION = 10;

describe("transfers", () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  let url: string;

  beforeAll(async () => {
    ({ app, url } = await startTestApp());
    prisma = createOwnerClient();
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  const openWallet = (amountMinor?: string) =>
    openWalletFor(prisma, url, amountMinor);

  const openPair = async (amountMinor = "10000") => ({
    sender: await openWallet(amountMinor),
    recipient: await openWallet(),
  });

  const readBalance = async ({ walletId }: WalletOwner) => {
    const [wallet, ledger] = await Promise.all([
      prisma.wallet.findUniqueOrThrow({ where: { id: walletId } }),
      prisma.ledgerEntry.aggregate({
        where: { walletId },
        _sum: { amount: true },
      }),
    ]);
    expect(ledger._sum.amount ?? 0n).toBe(wallet.balance);
    return wallet.balance;
  };

  const countTransfers = ({ walletId }: WalletOwner) =>
    prisma.financialTransaction.count({ where: { sourceWalletId: walletId } });

  const findKey = ({ userId }: WalletOwner, key: string) =>
    prisma.idempotencyRecord.findFirst({
      where: { actorId: userId, operation: "TRANSFER", key },
    });

  const failLedgerInserts = async (
    { walletId }: WalletOwner,
    failures: number,
    sqlState: string,
  ) => {
    await prisma.$executeRaw`CREATE SEQUENCE injected_failures`;
    await prisma.$executeRawUnsafe(
      `CREATE FUNCTION fail_transfer_for_test() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$ BEGIN IF NEW."walletId" = '${walletId}' AND nextval('injected_failures') <= ${failures} THEN RAISE EXCEPTION 'injected failure' USING ERRCODE = '${sqlState}'; END IF; RETURN NEW; END; $$`,
    );
    await prisma.$executeRaw`CREATE TRIGGER fail_transfer_for_test BEFORE INSERT ON "LedgerEntry" FOR EACH ROW EXECUTE FUNCTION fail_transfer_for_test()`;

    return async () => {
      const [{ calls }] = await prisma.$queryRaw<
        [{ calls: bigint }]
      >`SELECT last_value AS calls FROM injected_failures`;
      await prisma.$executeRaw`DROP FUNCTION fail_transfer_for_test() CASCADE`;
      await prisma.$executeRaw`DROP SEQUENCE injected_failures`;
      return Number(calls);
    };
  };

  it("moves funds once with two balanced legs", async () => {
    const { sender, recipient } = await openPair();
    const response = await transfer(
      sender.client,
      `  ${recipient.email.toUpperCase()} `,
      "8000",
    );

    expect(response.status).toBe(201);
    expect(response.json).toEqual({
      transactionId: expect.any(String) as string,
      amountMinor: "8000",
      currency: "DEMO",
      status: "COMPLETED",
    });
    expect(await readBalance(sender)).toBe(2000n);
    expect(await readBalance(recipient)).toBe(8000n);

    const posted = await prisma.financialTransaction.findUniqueOrThrow({
      where: { id: String(response.json.transactionId) },
      include: {
        ledgerEntries: { orderBy: { amount: "asc" } },
        auditEvents: true,
      },
    });
    expect(posted).toMatchObject({
      type: "TRANSFER",
      amount: 8000n,
      sourceWalletId: sender.walletId,
      destinationWalletId: recipient.walletId,
      ledgerEntries: [
        { walletId: sender.walletId, amount: -8000n, balanceAfter: 2000n },
        { walletId: recipient.walletId, amount: 8000n, balanceAfter: 8000n },
      ],
      auditEvents: [
        {
          actorId: sender.userId,
          operation: "TRANSFER",
          outcome: "SUCCESS",
          requestId: response.headers.get("X-Request-Id"),
        },
      ],
    });
  });

  describe("concurrency", () => {
    it("never overspends when distinct requests race", async () => {
      const { sender, recipient } = await openPair();
      const responses = await Promise.all([
        transfer(sender.client, recipient.email, "8000"),
        transfer(sender.client, recipient.email, "8000"),
      ]);

      expect(responses.map(({ status }) => status).sort()).toEqual([201, 409]);
      expect(responses.find(({ status }) => status === 409)?.json.code).toBe(
        "INSUFFICIENT_FUNDS",
      );
      expect(await readBalance(sender)).toBe(2000n);
      expect(await readBalance(recipient)).toBe(8000n);
      expect(await countTransfers(sender)).toBe(1);
    });

    it("applies identical requests once and refuses a changed payload", async () => {
      const { sender, recipient } = await openPair();
      const other = await openWallet();
      const key = randomUUID();
      const responses = await Promise.all(
        Array.from({ length: IDENTICAL_REQUESTS }, () =>
          transfer(sender.client, recipient.email, "3000", key),
        ),
      );

      expect(new Set(responses.map(({ status }) => status))).toEqual(
        new Set([201]),
      );
      expect(new Set(responses.map(({ text }) => text)).size).toBe(1);

      for (const [email, amount] of [
        [recipient.email, "3001"],
        [other.email, "3000"],
      ]) {
        const changed = await transfer(sender.client, email, amount, key);
        expect(changed.status).toBe(409);
        expect(changed.json.code).toBe("IDEMPOTENCY_CONFLICT");
      }
      expect(await readBalance(sender)).toBe(7000n);
      expect(await readBalance(recipient)).toBe(3000n);
      expect(await readBalance(other)).toBe(0n);
      expect(await countTransfers(sender)).toBe(1);
    });

    it("completes opposite transfers and top-ups without losing funds", async () => {
      const first = await openWallet("50000");
      const second = await openWallet("50000");
      const responses = await Promise.all(
        Array.from({ length: TRANSFERS_PER_DIRECTION }, (_value, index) => [
          transfer(first.client, second.email, String(100 + index)),
          transfer(second.client, first.email, String(200 + index)),
          topUp(first.client, "10"),
        ]).flat(),
      );

      expect(new Set(responses.map(({ status }) => status))).toEqual(
        new Set([201]),
      );
      const toppedUp = 10n * BigInt(TRANSFERS_PER_DIRECTION);
      const netToFirst = 100n * BigInt(TRANSFERS_PER_DIRECTION);
      expect(await readBalance(first)).toBe(50000n + toppedUp + netToFirst);
      expect(await readBalance(second)).toBe(50000n - netToFirst);
    });

    it("keeps a circle of transfers free of deadlocks", async () => {
      const owners = await Promise.all(
        Array.from({ length: 4 }, () => openWallet("1000")),
      );
      const responses = await Promise.all(
        Array.from({ length: 6 }, () =>
          owners.map((owner, index) =>
            transfer(
              owner.client,
              owners[(index + 1) % owners.length].email,
              "100",
            ),
          ),
        ).flat(),
      );

      expect(new Set(responses.map(({ status }) => status))).toEqual(
        new Set([201]),
      );
      for (const owner of owners) expect(await readBalance(owner)).toBe(1000n);
    });
  });

  describe("failure and recovery", () => {
    it("rolls back after the debit and completes once on retry", async () => {
      const { sender, recipient } = await openPair();
      const key = randomUUID();
      const stopFailing = await failLedgerInserts(recipient, 1, "P0001");

      const failed = await transfer(
        sender.client,
        recipient.email,
        "4000",
        key,
      );
      expect(failed.status).toBe(500);
      expect(failed.json.code).toBe("INTERNAL_SERVER_ERROR");
      expect(await stopFailing()).toBe(1);
      expect(await readBalance(sender)).toBe(10000n);
      expect(await readBalance(recipient)).toBe(0n);
      expect(await countTransfers(sender)).toBe(0);
      expect(await findKey(sender, key)).toBeNull();

      const retried = await transfer(
        sender.client,
        recipient.email,
        "4000",
        key,
      );
      expect(retried.status).toBe(201);
      expect(await readBalance(sender)).toBe(6000n);
      expect(await readBalance(recipient)).toBe(4000n);
    });

    it.each(["40P01", "40001"])(
      "retries conflict %s and commits once",
      async (sqlState) => {
        const { sender, recipient } = await openPair();
        const stopFailing = await failLedgerInserts(recipient, 2, sqlState);

        const response = await transfer(sender.client, recipient.email, "4000");
        expect(await stopFailing()).toBe(3);
        expect(response.status).toBe(201);
        expect(await readBalance(sender)).toBe(6000n);
        expect(await countTransfers(sender)).toBe(1);
      },
    );

    it("stops after three conflicts and stays safe to repeat", async () => {
      const { sender, recipient } = await openPair();
      const key = randomUUID();
      const stopFailing = await failLedgerInserts(recipient, 100, "40P01");

      const busy = await transfer(sender.client, recipient.email, "4000", key);
      expect(await stopFailing()).toBe(3);
      expect(busy.status).toBe(503);
      expect(busy.json.code).toBe("RETRY_LATER");
      expect(await readBalance(sender)).toBe(10000n);
      expect(await findKey(sender, key)).toBeNull();

      const repeated = await transfer(
        sender.client,
        recipient.email,
        "4000",
        key,
      );
      expect(repeated.status).toBe(201);
      expect(await readBalance(sender)).toBe(6000n);
    });

    it("answers RETRY_LATER while the recipient stays locked", async () => {
      const { sender, recipient } = await openPair();
      const blocked = await prisma.$transaction(
        async (transaction) => {
          await transaction.$queryRaw`SELECT "id" FROM "Wallet" WHERE "id" = ${recipient.walletId}::uuid FOR UPDATE`;
          return transfer(sender.client, recipient.email, "4000");
        },
        { timeout: 15_000 },
      );
      expect(blocked.status).toBe(503);
      expect(blocked.json.code).toBe("RETRY_LATER");
      expect(await readBalance(sender)).toBe(10000n);
    });

    it("resolves a lost response with the same key after a restart", async () => {
      const { sender, recipient } = await openPair();
      const key = randomUUID();
      const abandoned = new AbortController();
      const lost = transfer(
        sender.client.withSignal(abandoned.signal),
        recipient.email,
        "4000",
        key,
      );
      const outcome = lost.then(
        () => "answered",
        () => "lost",
      );
      await expect
        .poll(() => findKey(sender, key), { interval: 1, timeout: 5_000 })
        .not.toBeNull();
      abandoned.abort();
      await outcome;

      const committed = await findKey(sender, key);
      const restarted = await startTestApp();
      const replayed = await transfer(
        sender.client.clone(restarted.url),
        recipient.email,
        "4000",
        key,
      );
      await restarted.app.close();

      expect(replayed.status).toBe(201);
      expect(replayed.headers.get("Idempotency-Replayed")).toBe("true");
      expect(replayed.json.transactionId).toBe(committed?.transactionId);
      expect(await readBalance(sender)).toBe(6000n);
      expect(await countTransfers(sender)).toBe(1);
    });
  });

  describe("rejections", () => {
    it("limits the authenticated actor even when client addresses change", async () => {
      const { sender, recipient } = await openPair();
      for (let count = 0; count < 30; count += 1) {
        const response = await transfer(
          sender.client.clone(),
          recipient.email,
          "1",
        );
        expect(response.status).toBe(201);
      }

      const blocked = await transfer(
        sender.client.clone(),
        recipient.email,
        "1",
      );
      expect(blocked.status).toBe(429);
      expect(blocked.json.code).toBe("RATE_LIMITED");
      expect(blocked.headers.get("Retry-After")).toBeTruthy();
      expect(await readBalance(sender)).toBe(9970n);
      expect(await readBalance(recipient)).toBe(30n);
      const another = await openWallet("100");
      expect(
        (await transfer(another.client, recipient.email, "1")).status,
      ).toBe(201);
    });

    it("rechecks recipient eligibility after waiting for its wallet lock", async () => {
      const { sender, recipient } = await openPair();
      let pending: ReturnType<typeof transfer> | undefined;

      await prisma.$transaction(async (transaction) => {
        await transaction.$queryRaw`SELECT "id" FROM "Wallet" WHERE "id" = ${recipient.walletId}::uuid FOR UPDATE`;
        pending = transfer(sender.client, recipient.email, "100");
        await vi.waitFor(async () => {
          const [{ blocked }] = await prisma.$queryRaw<[{ blocked: bigint }]>`
            SELECT count(*)::bigint AS "blocked"
            FROM pg_stat_activity
            WHERE datname = current_database()
              AND pid <> pg_backend_pid()
              AND wait_event_type = 'Lock'
              AND query LIKE '%FOR UPDATE%'`;
          expect(blocked).toBeGreaterThan(0n);
        });
        await transaction.user.update({
          where: { id: recipient.userId },
          data: { status: "DISABLED" },
        });
      });

      if (!pending) throw new Error("Transfer request did not start.");
      const response = await pending;
      expect(response.status).toBe(404);
      expect(response.json.code).toBe("RECIPIENT_UNAVAILABLE");
      expect(await readBalance(sender)).toBe(10000n);
      expect(await readBalance(recipient)).toBe(0n);
      expect(await countTransfers(sender)).toBe(0);
    });

    it("treats SQL-shaped recipient input as data and rejects SQL-shaped amounts", async () => {
      const { sender, recipient } = await openPair();
      const unavailable = await transfer(
        sender.client,
        "'OR'1'='1@" + randomUUID() + ".test",
        "1",
      );
      expect(unavailable.status).toBe(404);
      expect(unavailable.json.code).toBe("RECIPIENT_UNAVAILABLE");

      const invalid = await transfer(
        sender.client,
        recipient.email,
        "1;DROP TABLE Wallet",
      );
      expect(invalid.status).toBe(400);
      expect(await readBalance(sender)).toBe(10000n);
      expect(await readBalance(recipient)).toBe(0n);
      expect(await countTransfers(sender)).toBe(0);
    });

    it("refuses invalid, self and unauthorized transfers without effect", async () => {
      const { sender, recipient } = await openPair();
      const key = { "Idempotency-Key": randomUUID() };
      const valid = { recipientEmail: recipient.email, amountMinor: "100" };
      const anonymous = sender.client.clone();
      anonymous.cookies.delete("access_token");

      const attempts: Array<
        [Promise<{ status: number; json: object }>, number, string]
      > = [
        [transfer(sender.client, sender.email, "100"), 400, "SELF_TRANSFER"],
        [
          transfer(sender.client, sender.email.toUpperCase(), "100"),
          400,
          "SELF_TRANSFER",
        ],
        [transfer(sender.client, recipient.email, "0"), 400, "INVALID_AMOUNT"],
        [transfer(sender.client, recipient.email, "-5"), 400, "INVALID_AMOUNT"],
        [transfer(sender.client, recipient.email, 100), 400, "INVALID_AMOUNT"],
        [transfer(sender.client, "nobody", "100"), 400, "VALIDATION_ERROR"],
        [
          transfer(sender.client, recipient.email, "100", "x"),
          400,
          "IDEMPOTENCY_KEY_REQUIRED",
        ],
        [
          sender.client.post(
            "/wallet/transfers",
            { ...valid, senderId: recipient.userId },
            key,
          ),
          400,
          "VALIDATION_ERROR",
        ],
        [
          sender.client.post(
            "/wallet/transfers",
            { ...valid, currency: "USD" },
            key,
          ),
          400,
          "VALIDATION_ERROR",
        ],
        [
          sender.client.post("/wallet/transfers", valid, {
            ...key,
            "X-CSRF-Token": "forged",
          }),
          403,
          "CSRF_INVALID",
        ],
        [transfer(anonymous, recipient.email, "100"), 401, "UNAUTHENTICATED"],
      ];
      for (const [attempt, status, code] of attempts) {
        const response = await attempt;
        expect([response.status, response.json]).toMatchObject([
          status,
          { code },
        ]);
      }

      expect(await readBalance(sender)).toBe(10000n);
      expect(await readBalance(recipient)).toBe(0n);
      expect(await countTransfers(sender)).toBe(0);
    });

    it("treats unknown, disabled and wallet-less recipients alike", async () => {
      const { sender, recipient: disabled } = await openPair();
      await prisma.user.update({
        where: { id: disabled.userId },
        data: { status: "DISABLED" },
      });
      const administrator = await prisma.user.create({
        data: { email: uniqueEmail(), passwordHash: "x", role: "ADMIN" },
      });

      const bodies = new Set<string>();
      for (const email of [
        uniqueEmail(),
        disabled.email,
        administrator.email,
      ]) {
        const { status, json } = await transfer(sender.client, email, "100");
        expect(status).toBe(404);
        bodies.add(JSON.stringify([json.code, json.message]));
      }
      expect([...bodies]).toEqual([
        JSON.stringify([
          "RECIPIENT_UNAVAILABLE",
          "This recipient cannot receive funds.",
        ]),
      ]);
      expect(await readBalance(sender)).toBe(10000n);
    });

    it("keeps an insufficient-funds result for its key after funding", async () => {
      const { sender, recipient } = await openPair("100");
      const key = randomUUID();
      const attempt = () =>
        transfer(sender.client, recipient.email, "500", key);

      expect((await attempt()).json.code).toBe("INSUFFICIENT_FUNDS");
      await topUp(sender.client, "1000");
      const replayed = await attempt();
      expect(replayed.status).toBe(409);
      expect(replayed.json.code).toBe("INSUFFICIENT_FUNDS");
      expect(replayed.headers.get("Idempotency-Replayed")).toBe("true");
      expect(await readBalance(sender)).toBe(1100n);

      const fresh = await transfer(sender.client, recipient.email, "500");
      expect(fresh.status).toBe(201);
      expect(await readBalance(recipient)).toBe(500n);
      expect(
        await prisma.auditEvent.count({
          where: { actorId: sender.userId, outcome: "REJECTED" },
        }),
      ).toBe(1);
    });

    it("protects the recipient's maximum balance", async () => {
      const { sender, recipient } = await openPair();
      await prisma.wallet.update({
        where: { id: recipient.walletId },
        data: { balance: MAX_MINOR_UNITS - 99n },
      });

      const rejected = await transfer(sender.client, recipient.email, "100");
      expect(rejected.status).toBe(409);
      expect(rejected.json.code).toBe("BALANCE_LIMIT");
      expect(await readBalance(sender)).toBe(10000n);
      expect(
        (await transfer(sender.client, recipient.email, "99")).status,
      ).toBe(201);
    });
  });
});
