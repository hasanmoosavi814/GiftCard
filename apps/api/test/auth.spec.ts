import type { INestApplication } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type { PrismaClient } from "@generated/prisma/client";

import {
  ALLOWED_ORIGIN,
  BrowserClient,
  PASSWORD,
  uniqueEmail,
} from "./browser-client";
import { createOwnerClient } from "./owner-client";
import { SECRET_MARKER, startTestApp } from "./test-app";

const CONCURRENT_REQUESTS = 6;

describe("authentication", () => {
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

  const openClient = () => new BrowserClient(url).fetchCsrfToken();

  const registerClient = async (email = uniqueEmail()) => {
    const client = await openClient();
    const response = await client.post("/auth/register", {
      email,
      password: PASSWORD,
    });
    expect(response.status).toBe(201);
    return { client, email, response, userId: String(response.json.id) };
  };

  const findSessions = (userId: string) =>
    prisma.session.findMany({ where: { userId } });

  describe("registration", () => {
    it("creates one USER with one empty wallet and signs in", async () => {
      const email = uniqueEmail();
      const { client, response, userId } = await registerClient(
        `  ${email.toUpperCase()} `,
      );

      expect(response.json).toEqual({ id: userId, email, role: "USER" });
      const user = await prisma.user.findUniqueOrThrow({
        where: { email },
        include: { wallet: true },
      });
      expect(user.passwordHash).toMatch(/^\$argon2id\$/);
      expect(user.wallet?.balance).toBe(0n);
      expect((await client.get("/auth/me")).json).toEqual(response.json);
    });

    it("keeps one user and one wallet when registrations race", async () => {
      const email = uniqueEmail();
      const clients = await Promise.all(
        Array.from({ length: CONCURRENT_REQUESTS }, openClient),
      );
      const responses = await Promise.all(
        clients.map((client) =>
          client.post("/auth/register", { email, password: PASSWORD }),
        ),
      );

      const statuses = responses.map(({ status }) => status).sort();
      expect(statuses).toEqual([
        201,
        ...Array<number>(CONCURRENT_REQUESTS - 1).fill(409),
      ]);
      expect(
        responses.find(({ status }) => status === 409)?.json,
      ).toMatchObject({ code: "EMAIL_UNAVAILABLE" });
      expect(await prisma.user.count({ where: { email } })).toBe(1);
      expect(await prisma.wallet.count({ where: { user: { email } } })).toBe(1);
    });

    it("leaves no user or session when the wallet cannot be created", async () => {
      const email = `wallet-failure-${uniqueEmail()}`;
      await prisma.$executeRaw`CREATE FUNCTION fail_wallet_for_test() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF EXISTS (SELECT 1 FROM "User" WHERE "id" = NEW."userId" AND "email" LIKE 'wallet-failure-%') THEN RAISE EXCEPTION 'injected wallet failure'; END IF; RETURN NEW; END; $$`;
      await prisma.$executeRaw`CREATE TRIGGER fail_wallet_for_test BEFORE INSERT ON "Wallet" FOR EACH ROW EXECUTE FUNCTION fail_wallet_for_test()`;

      const client = await openClient();
      const response = await client.post("/auth/register", {
        email,
        password: PASSWORD,
      });
      await prisma.$executeRaw`DROP FUNCTION fail_wallet_for_test() CASCADE`;

      expect(response.status).toBe(500);
      expect(response.json).toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
      expect(response.setCookies).toEqual([]);
      expect(await prisma.user.count({ where: { email } })).toBe(0);
      expect(await prisma.session.count({ where: { user: { email } } })).toBe(
        0,
      );

      const retry = await client.post("/auth/register", {
        email,
        password: PASSWORD,
      });
      expect(retry.status).toBe(201);
    });

    it.each([
      ["role", { role: "ADMIN" }],
      ["sender", { senderId: "someone-else" }],
      ["balance", { balance: "1000" }],
    ])("rejects an injected %s field", async (_name, extra) => {
      const email = uniqueEmail();
      const client = await openClient();
      const response = await client.post("/auth/register", {
        email,
        password: PASSWORD,
        ...extra,
      });

      expect(response.status).toBe(400);
      expect(response.json).toMatchObject({ code: "VALIDATION_ERROR" });
      expect(await prisma.user.count({ where: { email } })).toBe(0);
    });

    it.each([
      ["no body", undefined],
      ["an invalid email", { email: "nope", password: PASSWORD }],
      ["a short password", { email: "a@example.test", password: "short1" }],
      [
        "a long password",
        { email: "a@example.test", password: "a1".repeat(65) },
      ],
      ["non-string values", { email: { a: 1 }, password: ["x"] }],
    ])("rejects %s", async (_name, body) => {
      const response = await (await openClient()).post("/auth/register", body);
      expect(response.status).toBe(400);
      expect(response.json).toMatchObject({ code: "VALIDATION_ERROR" });
    });
  });

  describe("login", () => {
    it("signs in with a differently cased email", async () => {
      const { email, userId } = await registerClient();
      const client = await openClient();
      const response = await client.post("/auth/login", {
        email: email.toUpperCase(),
        password: PASSWORD,
      });

      expect(response.status).toBe(200);
      expect(response.json).toEqual({ id: userId, email, role: "USER" });
    });

    it("answers wrong password, unknown email and disabled user alike", async () => {
      const { email } = await registerClient();
      const disabled = await registerClient();
      await prisma.user.update({
        where: { id: disabled.userId },
        data: { status: "DISABLED" },
      });

      const attempts = [
        { email, password: "wrong-password-1" },
        { email: uniqueEmail(), password: PASSWORD },
        { email: disabled.email, password: PASSWORD },
      ];
      for (const attempt of attempts) {
        const client = await openClient();
        const { status, json, setCookies } = await client.post(
          "/auth/login",
          attempt,
        );
        expect(status).toBe(401);
        expect(json).toEqual({
          code: "INVALID_CREDENTIALS",
          message: "Email or password is incorrect.",
          requestId: expect.any(String) as string,
        });
        expect(setCookies).toEqual([]);
      }
      expect((await disabled.client.get("/auth/me")).status).toBe(401);
    });

    it("throttles repeated attempts per client address", async () => {
      const client = await openClient();
      const attempt = () =>
        client.post("/auth/login", { email: "x", password: "y" });

      for (let count = 0; count < 10; count += 1)
        expect((await attempt()).status).toBe(400);
      const blocked = await attempt();
      expect(blocked.status).toBe(429);
      expect(blocked.json).toMatchObject({ code: "RATE_LIMITED" });
      expect(blocked.headers.get("Retry-After")).toBeTruthy();

      const otherAddress = await openClient();
      const other = await otherAddress.post("/auth/login", {
        email: uniqueEmail(),
        password: PASSWORD,
      });
      expect(other.status).toBe(401);
    });
  });

  describe("client address", () => {
    it.each([
      ["no proxy is configured", ""],
      ["the request does not come from a trusted proxy", "10.0.0.0/8"],
    ])("ignores a forged address when %s", async (_name, trustProxy) => {
      process.env.TRUST_PROXY = trustProxy;
      const untrusting = await startTestApp();
      process.env.TRUST_PROXY = "loopback";
      try {
        const statuses: number[] = [];
        for (let count = 0; count < 11; count += 1) {
          const client = await new BrowserClient(
            untrusting.url,
          ).fetchCsrfToken();
          const { status } = await client.post("/auth/login", {});
          statuses.push(status);
        }
        expect(statuses).toEqual([...Array<number>(10).fill(400), 429]);
      } finally {
        await untrusting.app.close();
      }
    });
  });

  describe("cookies", () => {
    it("uses HttpOnly strict cookies and never returns tokens as JSON", async () => {
      const { client, response } = await registerClient();

      expect(response.setCookies).toHaveLength(2);
      for (const cookie of response.setCookies) {
        expect(cookie).toContain("HttpOnly");
        expect(cookie).toContain("SameSite=Strict");
      }
      for (const name of ["access_token", "refresh_token"])
        expect(response.text).not.toContain(client.cookies.get(name));
      expect(response.text).not.toContain("argon2");
    });
  });

  describe("CSRF and origin", () => {
    it("rejects unsafe requests without a matching token", async () => {
      const { client } = await registerClient();
      for (const path of ["/auth/login", "/auth/refresh", "/auth/logout"])
        for (const token of ["", "forged"]) {
          const response = await client.post(path, undefined, {
            "X-CSRF-Token": token,
          });
          expect(response.status).toBe(403);
          expect(response.json).toMatchObject({ code: "CSRF_INVALID" });
        }

      const withoutCookie = client.clone();
      withoutCookie.cookies.delete("csrf_token");
      expect((await withoutCookie.post("/auth/logout")).status).toBe(403);
      expect((await client.get("/auth/me")).status).toBe(200);
    });

    it("rejects missing, foreign and lookalike origins", async () => {
      const { client } = await registerClient();
      for (const origin of [
        "",
        "null",
        "https://evil.example",
        `${ALLOWED_ORIGIN}.evil.example`,
      ]) {
        const response = await client.post("/auth/logout", undefined, {
          Origin: origin,
        });
        expect(response.status).toBe(403);
        expect(response.json).toMatchObject({ code: "FORBIDDEN" });
      }
      expect((await client.get("/auth/me")).status).toBe(200);
    });

    it("grants CORS to the configured origin only", async () => {
      const client = new BrowserClient(url);
      const allowed = await client.get("/auth/csrf", {
        Origin: ALLOWED_ORIGIN,
      });
      const foreign = await client.get("/auth/csrf", {
        Origin: "https://evil.example",
      });

      const header = "Access-Control-Allow-Origin";
      expect(allowed.headers.get(header)).toBe(ALLOWED_ORIGIN);
      expect(foreign.headers.get(header)).toBeNull();
    });
  });

  describe("refresh", () => {
    it("rotates the token without extending the session", async () => {
      const { client, userId } = await registerClient();
      const oldToken = client.cookies.get("refresh_token");
      const [before] = await findSessions(userId);

      const response = await client.post("/auth/refresh");
      const [after] = await findSessions(userId);

      expect(response.status).toBe(200);
      expect(client.cookies.get("refresh_token")).not.toBe(oldToken);
      expect(after.rotationVersion).toBe(1);
      expect(after.expiresAt).toEqual(before.expiresAt);
      expect(after.refreshTokenHash).not.toContain(
        client.cookies.get("refresh_token"),
      );
      expect((await client.get("/auth/me")).status).toBe(200);
    });

    it("revokes the whole session when an old token is reused", async () => {
      const { client, userId } = await registerClient();
      const thief = client.clone();
      expect((await client.post("/auth/refresh")).status).toBe(200);

      const reuse = await thief.post("/auth/refresh");
      expect(reuse.status).toBe(401);
      expect(reuse.json).toMatchObject({ code: "UNAUTHENTICATED" });
      expect(thief.cookies.has("refresh_token")).toBe(false);

      const [session] = await findSessions(userId);
      expect(session.revokedAt).not.toBeNull();
      expect((await client.get("/auth/me")).status).toBe(401);
      expect((await client.post("/auth/refresh")).status).toBe(401);
    });

    it("never lets one token rotate twice under concurrency", async () => {
      const { client, userId } = await registerClient();
      const responses = await Promise.all(
        Array.from({ length: CONCURRENT_REQUESTS }, () =>
          client.clone().post("/auth/refresh"),
        ),
      );

      const rotated = responses.filter(({ status }) => status === 200);
      expect(rotated).toHaveLength(1);
      const [session] = await findSessions(userId);
      expect(session.rotationVersion).toBe(1);
    });

    it("rejects expired, forged and access tokens", async () => {
      const expired = await registerClient();
      await prisma.session.updateMany({
        where: { userId: expired.userId },
        data: { expiresAt: new Date(Date.now() - 1_000) },
      });
      expect((await expired.client.get("/auth/me")).status).toBe(401);
      expect((await expired.client.post("/auth/refresh")).status).toBe(401);

      const { client, userId } = await registerClient();
      const [session] = await findSessions(userId);
      const forged = app
        .get(JwtService)
        .sign(
          { sub: userId, sid: session.id, ver: 0 },
          { secret: "attacker-secret-attacker-secret-attacker" },
        );
      for (const token of [forged, client.cookies.get("access_token")!]) {
        const attacker = client.clone();
        attacker.cookies.set("refresh_token", token);
        expect((await attacker.post("/auth/refresh")).status).toBe(401);
      }
      expect((await client.get("/auth/me")).status).toBe(200);
    });
  });

  describe("logout", () => {
    it("revokes only the current session and clears its cookies", async () => {
      const { client, email } = await registerClient();
      const otherDevice = await openClient();
      await otherDevice.post("/auth/login", { email, password: PASSWORD });
      const copied = client.clone();

      expect((await client.post("/auth/logout")).status).toBe(204);
      expect(client.cookies.has("access_token")).toBe(false);
      expect(client.cookies.has("refresh_token")).toBe(false);
      expect((await copied.get("/auth/me")).status).toBe(401);
      expect((await copied.post("/auth/refresh")).status).toBe(401);
      expect((await otherDevice.get("/auth/me")).status).toBe(200);
      expect((await client.post("/auth/logout")).status).toBe(204);
    });
  });

  describe("access matrix", () => {
    it("denies undeclared routes by default and enforces roles", async () => {
      const anonymous = await openClient();
      const { client, userId } = await registerClient();
      const admin = await registerClient();
      await prisma.user.update({
        where: { id: admin.userId },
        data: { role: "ADMIN" },
      });

      for (const path of ["/probe/private", "/probe/admin", "/auth/me"])
        expect((await anonymous.get(path)).status).toBe(401);
      expect((await anonymous.post("/probe/private")).status).toBe(401);

      expect((await client.get("/probe/private")).json).toEqual({
        actorId: userId,
      });
      const forbidden = await client.get("/probe/admin");
      expect(forbidden.status).toBe(403);
      expect(forbidden.json).toMatchObject({ code: "FORBIDDEN" });
      expect((await admin.client.get("/probe/admin")).status).toBe(200);
    });
  });

  describe("error envelope", () => {
    it("hides internal details and correlates the request ID", async () => {
      const client = await openClient();
      const response = await client.get("/probe/failure", {
        "X-Request-Id": "trace-123",
      });
      expect(response.status).toBe(500);
      expect(response.json).toEqual({
        code: "INTERNAL_SERVER_ERROR",
        message: "Something went wrong. Please try again later.",
        requestId: "trace-123",
      });

      const unsafe = await client.get("/missing", { "X-Request-Id": "a b;c" });
      expect(unsafe.status).toBe(404);
      expect(unsafe.json.code).toBe("NOT_FOUND");
      expect(unsafe.json.requestId).toMatch(/^[0-9a-f-]{36}$/);
      expect(unsafe.headers.get("X-Request-Id")).toBe(unsafe.json.requestId);
    });

    it("rejects malformed, oversized and form bodies safely", async () => {
      const client = await openClient();
      const headers = {
        Origin: ALLOWED_ORIGIN,
        "X-CSRF-Token": client.csrfToken,
      };
      const malformed = await client.send("POST", "/auth/login", {
        rawBody: "{",
        headers,
      });
      const oversized = await client.send("POST", "/auth/login", {
        rawBody: JSON.stringify({ email: "a".repeat(20_000) }),
        headers,
      });
      const form = await client.send("POST", "/auth/login", {
        rawBody: "email=a%40example.test&password=abcdefgh1",
        headers: {
          ...headers,
          "Content-Type": "application/x-www-form-urlencoded",
        },
      });

      expect([malformed.status, malformed.json.code]).toEqual([
        400,
        "BAD_USER_INPUT",
      ]);
      expect([oversized.status, oversized.json.code]).toEqual([
        413,
        "BAD_USER_INPUT",
      ]);
      expect([form.status, form.json.code]).toEqual([400, "VALIDATION_ERROR"]);

      const compressed = await client.send("POST", "/auth/login", {
        rawBody: "{}",
        headers: { ...headers, "Content-Encoding": "gzip" },
      });
      expect([compressed.status, compressed.json.code]).toEqual([
        415,
        "BAD_USER_INPUT",
      ]);
    });

    it("sets security headers and forbids caching", async () => {
      const { headers } = await new BrowserClient(url).get("/auth/csrf");
      expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
      expect(headers.get("Content-Security-Policy")).toBeTruthy();
      expect(headers.get("X-Powered-By")).toBeNull();
      expect(headers.get("Cache-Control")).toBe("no-store");
    });
  });

  describe("logs", () => {
    it("never contain credentials, tokens or error messages", async () => {
      const written: string[] = [];
      const capture = (chunk: string | Uint8Array) => {
        written.push(String(chunk));
        return true;
      };
      const spies = [
        vi.spyOn(process.stdout, "write").mockImplementation(capture),
        vi.spyOn(process.stderr, "write").mockImplementation(capture),
        ...(["log", "warn", "error", "info"] as const).map((level) =>
          vi
            .spyOn(console, level)
            .mockImplementation((...parts) => written.push(parts.join(" "))),
        ),
      ];

      const { client, email } = await registerClient();
      const tokens = [...client.cookies.values()];
      const stale = client.clone();
      await client.post("/auth/refresh");
      await stale.post("/auth/refresh");
      await (
        await openClient()
      ).post("/auth/register", {
        email,
        password: PASSWORD,
      });
      await client.get("/probe/failure", { "X-Request-Id": "trace-logged" });
      await prisma.user
        .create({
          data: { email, passwordHash: SECRET_MARKER, unknown: true } as never,
        })
        .catch(() => undefined);
      spies.forEach((spy) => spy.mockRestore());

      const output = written.join("\n");
      expect(output).toContain("refresh_token_reused");
      expect(output).toContain('"requestId":"trace-logged"');
      for (const secret of [
        PASSWORD,
        email,
        SECRET_MARKER,
        "argon2id",
        ...tokens,
        ...client.cookies.values(),
      ])
        expect(output).not.toContain(secret);
    });
  });
});
