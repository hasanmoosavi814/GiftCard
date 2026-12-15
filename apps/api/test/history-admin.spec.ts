import type { INestApplication } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createAdmin } from "@auth/helpers/create-admin.helper";
import type { PrismaClient } from "@generated/prisma/client";

import { BrowserClient, PASSWORD, uniqueEmail } from "./browser-client";
import { createWallet, postTopUp } from "./fixtures";
import {
  openWallet as openWalletFor,
  topUp,
  transfer,
  type WalletOwner,
} from "./money-client";
import { createOwnerClient } from "./owner-client";
import { startTestApp } from "./test-app";

type Item = Record<string, unknown>;
type PageBody = { items: Item[]; nextCursor: string | null };

const TIED_TRANSACTIONS = 23;
const TIED_AT = new Date("2026-01-15T10:00:00.000Z");
const MAX_PAGES = 100;

describe("history and admin reads", () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  let url: string;
  let admin: BrowserClient;
  let adminId: string;

  const openWallet = (amountMinor?: string) =>
    openWalletFor(prisma, url, amountMinor);

  const read = async (
    client: BrowserClient,
    path: string,
    query: Record<string, string> = {},
  ) => {
    const { status, json } = await client.get(
      `${path}?${new URLSearchParams(query).toString()}`,
    );
    expect([status, json]).toMatchObject([200, {}]);
    return json as PageBody;
  };

  const readAllPages = async (
    client: BrowserClient,
    path: string,
    query: Record<string, string>,
  ) => {
    const items: Item[] = [];
    let cursor: string | null = null;
    for (let page = 0; page < MAX_PAGES; page += 1) {
      const body: PageBody = await read(client, path, {
        ...query,
        ...(cursor ? { cursor } : {}),
      });
      items.push(...body.items);
      cursor = body.nextCursor;
      if (!cursor) return items;
    }
    throw new Error("Pagination did not finish.");
  };

  const postTied = async ({ walletId }: Pick<WalletOwner, "walletId">) => {
    for (let count = 0; count < TIED_TRANSACTIONS; count += 1)
      await postTopUp(prisma, walletId, BigInt(count + 1), TIED_AT);
  };

  beforeAll(async () => {
    ({ app, url } = await startTestApp());
    prisma = createOwnerClient();

    const email = uniqueEmail();
    await createAdmin({ ADMIN_EMAIL: email, ADMIN_PASSWORD: PASSWORD });
    admin = await new BrowserClient(url).fetchCsrfToken();
    const login = await admin.post("/auth/login", {
      email,
      password: PASSWORD,
    });
    expect(login.json.role).toBe("ADMIN");
    adminId = String(login.json.id);
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  describe("own history", () => {
    it("shows one transfer from each side and hides it from others", async () => {
      const sender = await openWallet("10000");
      const recipient = await openWallet();
      const outsider = await openWallet();
      const sent = await transfer(sender.client, recipient.email, "8000");

      const sentItem = {
        transactionId: sent.json.transactionId,
        type: "TRANSFER",
        amountMinor: "8000",
        currency: "DEMO",
        status: "COMPLETED",
        createdAt: expect.stringMatching(/^\d{4}-.*Z$/) as string,
      };
      const senderPage = await read(sender.client, "/wallet/transactions");
      expect(senderPage.nextCursor).toBeNull();
      expect(senderPage.items).toEqual([
        { ...sentItem, direction: "OUTGOING" },
        {
          ...sentItem,
          transactionId: expect.any(String) as string,
          type: "TOP_UP",
          amountMinor: "10000",
          direction: "INCOMING",
        },
      ]);
      expect(await read(recipient.client, "/wallet/transactions")).toEqual({
        items: [{ ...sentItem, direction: "INCOMING" }],
        nextCursor: null,
      });
      expect(await read(outsider.client, "/wallet/transactions")).toEqual({
        items: [],
        nextCursor: null,
      });
    });

    it("omits rejected requests", async () => {
      const owner = await openWallet();
      expect((await topUp(owner.client, "100001")).status).toBe(409);
      expect((await read(owner.client, "/wallet/transactions")).items).toEqual(
        [],
      );
    });

    it("pages through tied timestamps without gaps or duplicates", async () => {
      const owner = await openWallet("500");
      await postTied(owner);
      const recipient = await openWallet();
      await transfer(owner.client, recipient.email, "5");

      const expected = await prisma.financialTransaction.findMany({
        where: {
          OR: [
            { sourceWalletId: owner.walletId },
            { destinationWalletId: owner.walletId },
          ],
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: { id: true },
      });
      for (const limit of ["1", "7", "25", "100"]) {
        const items = await readAllPages(owner.client, "/wallet/transactions", {
          limit,
        });
        expect(items.map(({ transactionId }) => transactionId)).toEqual(
          expected.map(({ id }) => id),
        );
      }
    });

    it("keeps later pages stable when new transactions arrive", async () => {
      const owner = await openWallet();
      await postTied(owner);
      const first = await read(owner.client, "/wallet/transactions", {
        limit: "10",
      });
      await topUp(owner.client, "100");
      const second = await read(owner.client, "/wallet/transactions", {
        limit: "100",
        cursor: String(first.nextCursor),
      });

      const ids = [...first.items, ...second.items].map(
        ({ transactionId }) => transactionId,
      );
      expect(ids).toHaveLength(TIED_TRANSACTIONS);
      expect(new Set(ids).size).toBe(TIED_TRANSACTIONS);
    });

    it("filters by type and half-open date range", async () => {
      const owner = await openWallet("500");
      const recipient = await openWallet();
      await transfer(owner.client, recipient.email, "5");
      await postTopUp(prisma, owner.walletId, 7n, TIED_AT);
      const later = new Date(TIED_AT.getTime() + 1);
      await postTopUp(prisma, owner.walletId, 8n, later);

      const amounts = async (query: Record<string, string>) =>
        (await read(owner.client, "/wallet/transactions", query)).items.map(
          ({ amountMinor }) => amountMinor,
        );
      expect(await amounts({ type: "TRANSFER" })).toEqual(["5"]);
      expect(await amounts({ type: "TOP_UP" })).toEqual(["500", "8", "7"]);
      expect(
        await amounts({
          from: TIED_AT.toISOString(),
          to: later.toISOString(),
        }),
      ).toEqual(["7"]);
      expect(await amounts({ from: "2026-01-15T13:30:00.001+03:30" })).toEqual([
        "5",
        "500",
        "8",
      ]);
    });

    it("cannot reach another wallet with a borrowed cursor", async () => {
      const owner = await openWallet();
      await postTied(owner);
      const { nextCursor } = await read(owner.client, "/wallet/transactions", {
        limit: "5",
      });
      const outsider = await openWallet();
      expect(
        await read(outsider.client, "/wallet/transactions", {
          cursor: String(nextCursor),
        }),
      ).toEqual({ items: [], nextCursor: null });
    });
  });

  it("rejects invalid filters on every list", async () => {
    const { client } = await openWallet();
    const encode = (value: unknown) =>
      Buffer.from(JSON.stringify(value)).toString("base64url");
    const invalid = [
      "limit=0",
      "limit=101",
      "limit=-1",
      "limit=1.5",
      "limit=abc",
      "limit=",
      "limit=5&limit=6",
      "cursor=%00",
      "cursor=not-a-cursor",
      `cursor=${encode({})}`,
      `cursor=${encode(["2026-01-01T00:00:00Z", "1' OR '1'='1"])}`,
      `cursor=${encode(["0000-01-01T00:00:00Z", randomUUID()])}`,
      `cursor=${"A".repeat(5000)}`,
      "from=yesterday",
      "from=2026-01-01",
      "to=0000-01-01T00:00:00Z",
      "from=2026-01-02T00:00:00Z&to=2026-01-01T00:00:00Z",
    ];
    const targets: Array<[BrowserClient, string, string[]]> = [
      [client, "/wallet/transactions", ["type=GIFT", "type=TOP_UP;DROP"]],
      [admin, "/admin/transactions", ["type=GIFT"]],
      [admin, "/admin/users", ["status=BANNED"]],
    ];

    for (const [reader, path, extra] of targets) {
      for (const query of [...invalid, ...extra]) {
        const { status, json } = await reader.get(`${path}?${query}`);
        expect([query, status, json.code]).toEqual([
          query,
          400,
          "INVALID_FILTER",
        ]);
      }
      for (const query of ["userId=1", "orderBy=passwordHash"]) {
        const { status } = await reader.get(`${path}?${query}`);
        expect(status).toBe(400);
      }
    }
  });

  describe("admin", () => {
    it("is closed to anonymous visitors and users", async () => {
      const { client } = await openWallet();
      const anonymous = new BrowserClient(url);
      for (const path of ["/admin/users", "/admin/transactions"]) {
        expect((await anonymous.get(path)).status).toBe(401);
        const forbidden = await client.get(path);
        expect(forbidden.status).toBe(403);
        expect(forbidden.json.code).toBe("FORBIDDEN");
      }
      expect((await anonymous.get("/wallet/transactions")).status).toBe(401);
      expect((await admin.get("/wallet/transactions")).status).toBe(403);
    });

    it("lists every user once with allowlisted fields only", async () => {
      const owner = await openWallet("250");
      const items = await readAllPages(admin, "/admin/users", {
        limit: "50",
      });

      expect(new Set(items.map(({ id }) => id)).size).toBe(items.length);
      expect(items).toHaveLength(await prisma.user.count());
      expect(items.find(({ id }) => id === owner.userId)).toEqual({
        id: owner.userId,
        email: owner.email,
        role: "USER",
        status: "ACTIVE",
        createdAt: expect.any(String) as string,
        wallet: { id: owner.walletId, balanceMinor: "250", currency: "DEMO" },
      });
      expect(items.find(({ id }) => id === adminId)).toMatchObject({
        role: "ADMIN",
        wallet: null,
      });
      const body = JSON.stringify(items);
      for (const secret of [
        "passwordHash",
        "argon2",
        "refreshToken",
        "session",
      ])
        expect(body).not.toContain(secret);
    });

    it("filters users by status and creation time", async () => {
      const { userId } = await createWallet(prisma);
      await prisma.user.update({
        where: { id: userId },
        data: { status: "DISABLED", createdAt: TIED_AT },
      });
      const items = await readAllPages(admin, "/admin/users", {
        status: "DISABLED",
        to: new Date(TIED_AT.getTime() + 1).toISOString(),
      });
      expect(items.map(({ id }) => id)).toEqual([userId]);
    });

    it("lists transactions of all users with wallet references", async () => {
      const sender = await openWallet("900");
      const recipient = await openWallet();
      const since = new Date().toISOString();
      const sent = await transfer(sender.client, recipient.email, "300");

      const { items } = await read(admin, "/admin/transactions", {
        from: since,
        type: "TRANSFER",
      });
      expect(items).toEqual([
        {
          transactionId: sent.json.transactionId,
          type: "TRANSFER",
          amountMinor: "300",
          currency: "DEMO",
          status: "COMPLETED",
          createdAt: expect.any(String) as string,
          sourceWalletId: sender.walletId,
          destinationWalletId: recipient.walletId,
        },
      ]);
    });

    it("pages all transactions without duplicates", async () => {
      await postTied(await createWallet(prisma));
      const items = await readAllPages(admin, "/admin/transactions", {
        limit: "9",
        from: TIED_AT.toISOString(),
        to: new Date(TIED_AT.getTime() + 1).toISOString(),
      });
      const expected = await prisma.financialTransaction.findMany({
        where: { createdAt: TIED_AT },
        orderBy: { id: "desc" },
        select: { id: true },
      });
      expect(items.map(({ transactionId }) => transactionId)).toEqual(
        expected.map(({ id }) => id),
      );
    });

    it("audits each read and returns nothing when the audit fails", async () => {
      const countReads = (operation: string) =>
        prisma.auditEvent.count({ where: { actorId: adminId, operation } });
      const before = await countReads("ADMIN_LIST_USERS");
      const response = await admin.get("/admin/users?limit=1", {
        "X-Request-Id": "audited-read",
      });
      expect(response.status).toBe(200);
      expect(await countReads("ADMIN_LIST_USERS")).toBe(before + 1);
      expect(
        await prisma.auditEvent.findFirstOrThrow({
          where: { actorId: adminId, requestId: "audited-read" },
        }),
      ).toMatchObject({
        operation: "ADMIN_LIST_USERS",
        outcome: "SUCCESS",
        transactionId: null,
      });

      await prisma.$executeRawUnsafe(
        `CREATE FUNCTION fail_audit_for_test() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW."actorId" = '${adminId}' THEN RAISE EXCEPTION 'injected audit failure'; END IF; RETURN NEW; END; $$`,
      );
      await prisma.$executeRaw`CREATE TRIGGER fail_audit_for_test BEFORE INSERT ON "AuditEvent" FOR EACH ROW EXECUTE FUNCTION fail_audit_for_test()`;
      const failures = [
        await admin.get("/admin/users"),
        await admin.get("/admin/transactions"),
      ];
      await prisma.$executeRaw`DROP FUNCTION fail_audit_for_test() CASCADE`;
      for (const { status, json } of failures) {
        expect(status).toBe(500);
        expect(Object.keys(json)).toEqual(["code", "message", "requestId"]);
      }
    });

    it("offers no way to change balances, users or the ledger", async () => {
      const owner = await openWallet("400");
      const headers = {
        Origin: "http://localhost:3000",
        "X-CSRF-Token": admin.csrfToken,
      };
      for (const path of [
        "/admin/users",
        `/admin/users/${owner.userId}`,
        "/admin/transactions",
        `/admin/wallets/${owner.walletId}`,
      ])
        for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
          const { status } = await admin.send(method, path, {
            headers,
            body: { balance: "1" },
          });
          expect(status).toBe(404);
        }
      expect((await topUp(admin, "100")).status).toBe(403);
      expect((await transfer(admin, owner.email, "100")).status).toBe(403);
      expect((await owner.client.get("/wallet")).json.balanceMinor).toBe("400");
    });
  });
});
