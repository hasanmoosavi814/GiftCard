import type { INestApplication } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { createAdmin } from "@auth/helpers/create-admin.helper";
import type { PrismaClient } from "@generated/prisma/client";

import { BrowserClient, PASSWORD, uniqueEmail } from "./browser-client";
import { openWallet, topUp, transfer } from "./money-client";
import { createOwnerClient } from "./owner-client";
import { SECRET_MARKER, startTestApp } from "./test-app";

type LogLine = Record<string, unknown> & { message: string; context: string };

describe("structured logs", () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  let url: string;

  beforeAll(async () => {
    ({ app, url } = await startTestApp(["error", "warn", "log"]));
    prisma = createOwnerClient();
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  const capture = async (work: () => Promise<unknown>) => {
    const written: string[] = [];
    const record = (chunk: string | Uint8Array) => {
      written.push(String(chunk));
      return true;
    };
    const spies = [
      vi.spyOn(process.stdout, "write").mockImplementation(record),
      vi.spyOn(process.stderr, "write").mockImplementation(record),
    ];
    try {
      await work();
      await new Promise((resolve) => setTimeout(resolve, 50));
    } finally {
      spies.forEach((spy) => spy.mockRestore());
    }

    const text = written.join("");
    const lines = text
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line) as LogLine);
    return { text, lines };
  };

  const findEvent = (lines: LogLine[], message: string, requestId: string) =>
    lines.filter(
      (line) => line.message === message && line.requestId === requestId,
    );

  const trace = (requestId: string) => ({ "X-Request-Id": requestId });

  it("writes one line per request with the route pattern only", async () => {
    const { client, userId } = await openWallet(prisma, url);
    const { lines, text } = await capture(() =>
      client.get("/wallet/transactions?limit=5&type=TOP_UP", trace("req-1")),
    );

    expect(findEvent(lines, "request_completed", "req-1")).toEqual([
      expect.objectContaining({
        level: "log",
        context: "Http",
        method: "GET",
        route: "/api/v1/wallet/transactions",
        status: 200,
        actorId: userId,
        durationMs: expect.any(Number) as number,
        isAborted: false,
      }),
    ]);
    expect(text).not.toContain("limit=5");
  });

  it("correlates a forced error without exposing its message", async () => {
    const client = new BrowserClient(url);
    let body: Record<string, unknown> = {};
    const { lines, text } = await capture(async () => {
      body = (await client.get("/probe/failure", trace("req-2"))).json;
    });

    expect(body).toEqual({
      code: "INTERNAL_SERVER_ERROR",
      message: "Something went wrong. Please try again later.",
      requestId: "req-2",
    });
    const [failure] = findEvent(lines, "request_failed", "req-2");
    expect(failure).toMatchObject({
      level: "error",
      route: "/api/v1/probe/failure",
      status: 500,
      errorCode: "INTERNAL_SERVER_ERROR",
      error: expect.stringContaining("ProbeController.fail") as string,
    });
    expect(findEvent(lines, "request_completed", "req-2")).toHaveLength(1);
    expect(text).not.toContain(SECRET_MARKER);
  });

  it("logs rejected access and unmatched routes", async () => {
    const { client, userId } = await openWallet(prisma, url);
    const { lines } = await capture(async () => {
      await new BrowserClient(url).get("/wallet", trace("req-401"));
      await client.get("/admin/users", trace("req-403"));
      await client.post("/auth/logout", undefined, {
        "X-CSRF-Token": "forged",
        ...trace("req-csrf"),
      });
      await client.get("/unknown/secret-path", trace("req-404"));
    });

    expect(findEvent(lines, "access_rejected", "req-401")).toMatchObject([
      { level: "warn", status: 401, errorCode: "UNAUTHENTICATED" },
    ]);
    expect(findEvent(lines, "access_rejected", "req-403")).toMatchObject([
      { status: 403, errorCode: "FORBIDDEN", actorId: userId },
    ]);
    expect(findEvent(lines, "access_rejected", "req-csrf")).toMatchObject([
      { status: 403, errorCode: "CSRF_INVALID" },
    ]);
    expect(findEvent(lines, "access_rejected", "req-404")).toEqual([]);
    expect(findEvent(lines, "request_completed", "req-404")).toMatchObject([
      { route: "unmatched", status: 404, errorCode: "NOT_FOUND" },
    ]);
  });

  it("logs admin reads separately without the returned data", async () => {
    const owner = await openWallet(prisma, url, "100");
    const email = uniqueEmail();
    await createAdmin({ ADMIN_EMAIL: email, ADMIN_PASSWORD: PASSWORD });
    const admin = await new BrowserClient(url).fetchCsrfToken();
    await admin.post("/auth/login", { email, password: PASSWORD });

    const { lines, text } = await capture(() =>
      admin.get("/admin/users?limit=100", trace("req-admin")),
    );
    expect(findEvent(lines, "admin_read", "req-admin")).toMatchObject([
      { operation: "ADMIN_LIST_USERS", context: "AdminService" },
    ]);
    for (const personalData of [owner.email, email, owner.walletId])
      expect(text).not.toContain(personalData);
  });

  it("logs a rollback outside the transaction and keeps no success audit", async () => {
    const sender = await openWallet(prisma, url, "1000");
    const recipient = await openWallet(prisma, url);
    const key = randomUUID();
    await prisma.$executeRawUnsafe(
      `CREATE FUNCTION fail_logged_transfer() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW."walletId" = '${recipient.walletId}' THEN RAISE EXCEPTION '${SECRET_MARKER}'; END IF; RETURN NEW; END; $$`,
    );
    await prisma.$executeRaw`CREATE TRIGGER fail_logged_transfer BEFORE INSERT ON "LedgerEntry" FOR EACH ROW EXECUTE FUNCTION fail_logged_transfer()`;

    const { lines, text } = await capture(() =>
      transfer(sender.client, recipient.email, "400", key),
    );
    await prisma.$executeRaw`DROP FUNCTION fail_logged_transfer() CASCADE`;

    const rolledBack = lines.filter(
      ({ message }) => message === "money_rolled_back",
    );
    expect(rolledBack).toMatchObject([
      { level: "error", operation: "TRANSFER", actorId: sender.userId },
    ]);
    expect(text).not.toContain(SECRET_MARKER);

    const countAudits = () =>
      prisma.auditEvent.count({
        where: { actorId: sender.userId, operation: "TRANSFER" },
      });
    expect(await countAudits()).toBe(0);
    await transfer(sender.client, recipient.email, "400", key);
    expect(await countAudits()).toBe(1);
  });

  it("keeps successful health checks quiet", async () => {
    const { lines } = await capture(() => fetch(`${url}/health`));
    expect(lines).toEqual([]);
  });

  it("never contains credentials, tokens, keys or request bodies", async () => {
    const key = randomUUID();
    let secrets: string[] = [];
    const { text, lines } = await capture(async () => {
      const sender = await openWallet(prisma, url, "1000");
      const recipient = await openWallet(prisma, url);
      const { client } = sender;
      const before = [...client.cookies.values()];
      await client.post("/auth/refresh");
      await client.post("/auth/login", {
        email: sender.email,
        password: "wrong-password-1",
      });
      await topUp(client, "777", key);
      await transfer(client, recipient.email, "123", key);
      await client.get("/auth/me", { Authorization: "Bearer header-secret" });
      await client.post("/auth/logout");
      secrets = [
        ...before,
        ...client.cookies.values(),
        client.csrfToken,
        sender.email,
        recipient.email,
        PASSWORD,
        "wrong-password-1",
        "header-secret",
        "argon2id",
        key,
        '"777"',
      ];
    });

    expect(lines.length).toBeGreaterThan(10);
    for (const secret of secrets) expect(text).not.toContain(secret);
  });
});
