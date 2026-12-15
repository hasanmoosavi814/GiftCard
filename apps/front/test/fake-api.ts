import { vi } from "vitest";

const NETWORK_DELAY_MS = 5;

export const USER = { id: "1", email: "a@example.test", role: "USER" };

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
  const state = { browser, server, isOffline: false, calls: [] as string[] };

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
    return hasSession ? reply(200, USER) : fail(401, "UNAUTHENTICATED");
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
