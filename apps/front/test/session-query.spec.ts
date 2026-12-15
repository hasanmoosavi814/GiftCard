import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { countCalls, createFakeApi, installLocks, USER } from "./fake-api";

const REFRESH = "POST /auth/refresh";

const openTab = async () => {
  vi.resetModules();
  const { createStore } = await import("@store/helpers/create-store");
  const { api } = await import("@services/api");
  const store = createStore();

  return {
    store,
    readUser: () =>
      store.dispatch(
        api.endpoints.getCurrentUser.initiate(undefined, {
          forceRefetch: true,
          subscribe: false,
        }),
      ),
    login: (password: string) =>
      store.dispatch(
        api.endpoints.login.initiate({ email: USER.email, password }),
      ),
    logout: () => store.dispatch(api.endpoints.logout.initiate()),
    readStatus: () => store.getState().session.status,
  };
};

describe("session query", () => {
  let fake: ReturnType<typeof createFakeApi>;

  beforeEach(() => {
    installLocks();
    fake = createFakeApi();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("gets one CSRF token and reuses it", async () => {
    const tab = await openTab();
    expect((await tab.login("correct-pass-1")).data).toEqual(USER);
    expect((await tab.logout()).error).toBeUndefined();
    expect(countCalls(fake.calls, "GET /auth/csrf")).toBe(1);
  });

  it("renews a CSRF token that another tab replaced", async () => {
    const first = await openTab();
    const second = await openTab();
    await first.login("correct-pass-1");
    await second.login("correct-pass-1");

    expect((await first.logout()).error).toBeUndefined();
    expect(countCalls(fake.calls, "POST /auth/logout")).toBe(2);
  });

  it("refreshes once for concurrent expired requests", async () => {
    const tab = await openTab();
    const results = await Promise.all(
      Array.from({ length: 5 }, () => tab.readUser()),
    );
    for (const { data } of results) expect(data).toEqual(USER);
    expect(countCalls(fake.calls, REFRESH)).toBe(1);
    expect(fake.server.isRevoked).toBe(false);
  });

  it("refreshes once when two tabs expire together", async () => {
    const tabs = [await openTab(), await openTab()];
    const results = await Promise.all(
      tabs.flatMap((tab) => [tab.readUser(), tab.readUser()]),
    );

    for (const { data } of results) expect(data).toEqual(USER);
    expect(countCalls(fake.calls, REFRESH)).toBe(1);
    expect(fake.server.isRevoked).toBe(false);
  });

  it("ends the session when the server revoked a reused token", async () => {
    const tab = await openTab();
    fake.browser.refreshVersion = -1;

    const { error } = await tab.readUser();
    expect(error).toMatchObject({ status: 401 });
    expect(tab.readStatus()).toBe("expired");
    expect(countCalls(fake.calls, REFRESH)).toBe(1);
  });

  it("keeps the session open when the network fails", async () => {
    const tab = await openTab();
    fake.isOffline = true;

    const { error } = await tab.readUser();
    expect(error).toMatchObject({ status: "FETCH_ERROR" });
    expect(tab.readStatus()).toBe("unknown");
    expect(countCalls(fake.calls, REFRESH)).toBe(0);
  });

  it("does not refresh after wrong credentials", async () => {
    const tab = await openTab();
    const { error } = await tab.login("wrong-pass-1");
    expect(error).toMatchObject({ data: { code: "INVALID_CREDENTIALS" } });
    expect(countCalls(fake.calls, REFRESH)).toBe(0);
    expect(tab.readStatus()).toBe("unknown");
  });

  it("stores and logs nothing about the session", async () => {
    const logs = (["log", "info", "warn", "error"] as const).map((level) =>
      vi.spyOn(console, level),
    );
    const tab = await openTab();
    await tab.login("correct-pass-1");
    await tab.readUser();

    expect(localStorage).toHaveLength(0);
    expect(sessionStorage).toHaveLength(0);
    expect(document.cookie).toBe("");
    expect(JSON.stringify(tab.store.getState())).not.toMatch(
      /csrf-|correct-pass/,
    );
    for (const log of logs) expect(log).not.toHaveBeenCalled();
  });
});
