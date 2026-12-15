import { vi } from "vitest";

const NETWORK_DELAY_MS = 5;

export const USER = { id: "1", email: "a@example.test", role: "USER" };
export const OTHER_EMAIL = "b@example.test";
const HISTORY_PAGE_SIZE = 2;

type Entry = {
  transactionId: string;
  amountMinor: string;
  currency: "DEMO";
  status: "COMPLETED";
  type: "TOP_UP" | "TRANSFER";
  createdAt: string;
  direction: "INCOMING" | "OUTGOING";
};

type Stored = { payload: string; status: number; body: unknown };

const reply = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const fail = (status: number, code: string) =>
  reply(status, { code, message: "internal detail", requestId: "r" });

export const createFakeApi = () => {
  const browser = { isAccessValid: false, refreshVersion: 0, csrf: "" };
  const server = { refreshVersion: 0, isRevoked: false, csrfCount: 0 };
  const wallet = {
    balance: BigInt(0),
    entries: [] as Entry[],
    stored: new Map<string, Stored>(),
    keys: [] as string[],
    isNextResponseLost: false,
    historyFailures: 0,
  };
  const state = {
    browser,
    server,
    wallet,
    isOffline: false,
    calls: [] as string[],
  };

  const execute = (path: string, body: Record<string, string>) => {
    const amount = BigInt(body.amountMinor ?? "0");
    const isTransfer = path === "/wallet/transfers";
    if (isTransfer && body.recipientEmail === USER.email)
      return { status: 400, body: { code: "SELF_TRANSFER" } };
    if (isTransfer && body.recipientEmail !== OTHER_EMAIL)
      return { status: 404, body: { code: "RECIPIENT_UNAVAILABLE" } };
    if (isTransfer && amount > wallet.balance)
      return { status: 409, body: { code: "INSUFFICIENT_FUNDS" } };

    wallet.balance += isTransfer ? -amount : amount;
    const receipt = {
      transactionId: `00000000-0000-4000-8000-${String(wallet.entries.length + 1).padStart(12, "0")}`,
      amountMinor: body.amountMinor,
      currency: "DEMO" as const,
      status: "COMPLETED" as const,
    };
    wallet.entries.unshift({
      ...receipt,
      type: isTransfer ? "TRANSFER" : "TOP_UP",
      createdAt: new Date(
        Date.UTC(2026, 11, 15, 10, wallet.entries.length),
      ).toISOString(),
      direction: isTransfer ? "OUTGOING" : "INCOMING",
    });
    return { status: 201, body: receipt };
  };

  const moveMoney = async (request: Request, path: string) => {
    const key = request.headers.get("Idempotency-Key");
    if (!key) return fail(400, "IDEMPOTENCY_KEY_REQUIRED");
    wallet.keys.push(key);
    const payload = `${path} ${await request.text()}`;
    const stored = wallet.stored.get(key);
    if (stored && stored.payload !== payload)
      return fail(409, "IDEMPOTENCY_CONFLICT");

    const outcome =
      stored ?? execute(path, JSON.parse(payload.slice(path.length + 1)));
    if (!stored) wallet.stored.set(key, { payload, ...outcome });
    if (wallet.isNextResponseLost) {
      wallet.isNextResponseLost = false;
      throw new TypeError("Failed to fetch");
    }
    const response = reply(outcome.status, outcome.body);
    if (stored) response.headers.set("Idempotency-Replayed", "true");
    return response;
  };

  const readHistory = (url: URL) => {
    if (wallet.historyFailures > 0) {
      wallet.historyFailures -= 1;
      return fail(500, "INTERNAL_SERVER_ERROR");
    }
    const start = Number(url.searchParams.get("cursor") ?? "0");
    const end = start + HISTORY_PAGE_SIZE;
    return reply(200, {
      items: wallet.entries.slice(start, end),
      nextCursor: end < wallet.entries.length ? String(end) : null,
    });
  };

  const handle = async (request: Request): Promise<Response> => {
    const path = new URL(request.url).pathname.replace("/api/v1", "");
    state.calls.push(`${request.method} ${path}`);
    const presentedRefresh = browser.refreshVersion;
    const hasSession = browser.isAccessValid && !server.isRevoked;
    const presentedCsrf = browser.csrf;
    await new Promise((resolve) => setTimeout(resolve, NETWORK_DELAY_MS));
    if (state.isOffline) throw new TypeError("Failed to fetch");

    if (path === "/auth/csrf") {
      server.csrfCount += 1;
      browser.csrf = `csrf-${server.csrfCount}`;
      return reply(200, { csrfToken: browser.csrf });
    }
    if (
      request.method === "POST" &&
      (!presentedCsrf || request.headers.get("X-CSRF-Token") !== presentedCsrf)
    )
      return fail(403, "CSRF_INVALID");

    if (path === "/auth/refresh") {
      if (server.isRevoked || presentedRefresh !== server.refreshVersion) {
        server.isRevoked = true;
        return fail(401, "UNAUTHENTICATED");
      }
      server.refreshVersion += 1;
      browser.refreshVersion = server.refreshVersion;
      browser.isAccessValid = true;
      return reply(200, USER);
    }
    if (path === "/auth/login") {
      const { password } = (await request.json()) as { password: string };
      if (password !== "correct-pass-1")
        return fail(401, "INVALID_CREDENTIALS");
      browser.isAccessValid = true;
      return reply(200, USER);
    }
    if (path === "/auth/logout") {
      browser.isAccessValid = false;
      server.isRevoked = true;
      return reply(204);
    }
    if (!hasSession) return fail(401, "UNAUTHENTICATED");
    if (path === "/wallet")
      return reply(200, {
        balanceMinor: String(wallet.balance),
        currency: "DEMO",
      });
    if (path === "/wallet/transactions")
      return readHistory(new URL(request.url));
    if (path.startsWith("/wallet/")) return moveMoney(request, path);
    return reply(200, USER);
  };

  vi.stubGlobal("fetch", (input: RequestInfo, init?: RequestInit) =>
    handle(new Request(input, init)),
  );
  return state;
};

export const installLocks = () => {
  let queue: Promise<unknown> = Promise.resolve();
  Object.defineProperty(navigator, "locks", {
    configurable: true,
    value: {
      request: <TResult>(_name: string, work: () => Promise<TResult>) => {
        const result = queue.then(work);
        queue = result.catch(() => undefined);
        return result;
      },
    },
  });
};

export const countCalls = (calls: string[], call: string) =>
  calls.filter((made) => made === call).length;
