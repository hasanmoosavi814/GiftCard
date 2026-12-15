import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AccountSummary } from "@components/account-summary";
import { AuthForm } from "@components/auth-form";
import { AuthMode } from "@components/enums/auth-mode.enum";
import { LogoutButton } from "@components/logout-button";
import { SessionGate } from "@components/session-gate";

import { countCalls, createFakeApi, installLocks, USER } from "./fake-api";
import { renderApp } from "./render-app";

const replace = vi.hoisted(() => vi.fn());

vi.mock("@i18n/navigation", () => {
  const router = { replace };
  return { useRouter: () => router };
});

describe("authentication screens", () => {
  let fake: ReturnType<typeof createFakeApi>;

  beforeEach(() => {
    installLocks();
    fake = createFakeApi();
    replace.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  const fillForm = async (email: string, password: string) => {
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/email/i), email);
    await user.type(screen.getByLabelText("Password"), password);
    return user;
  };

  it.each(["en", "ar"] as const)(
    "shows translated field errors and focuses the first one in %s",
    async (locale) => {
      const { messages } = await renderApp(
        <AuthForm mode={AuthMode.REGISTER} />,
        locale,
      );
      const user = userEvent.setup();
      await user.click(
        screen.getByRole("button", { name: messages.auth.register.submit }),
      );

      const email = await screen.findByLabelText(messages.auth.email);
      expect(screen.getByText(messages.validation.emailRequired)).toBeTruthy();
      expect(
        screen.getByText(messages.validation.passwordRequired),
      ).toBeTruthy();
      expect(document.activeElement).toBe(email);
      expect(email.getAttribute("aria-invalid")).toBe("true");
      expect(email.getAttribute("aria-describedby")).toBe("email-error");
      expect(fake.calls).toEqual([]);
    },
  );

  it("explains weak passwords only when registering", async () => {
    await renderApp(<AuthForm mode={AuthMode.REGISTER} />);
    const user = await fillForm("a@example.test", "short");
    await user.tab();
    expect(await screen.findByText("Use at least 8 characters.")).toBeTruthy();
    cleanup();

    await renderApp(<AuthForm mode={AuthMode.LOGIN} />);
    const loginUser = await fillForm("a@example.test", "short");
    await loginUser.tab();
    expect(screen.queryByText("Use at least 8 characters.")).toBeNull();
  });

  it("sends one request for a double click and then opens the wallet", async () => {
    await renderApp(<AuthForm mode={AuthMode.LOGIN} />);
    const user = await fillForm("a@example.test", "correct-pass-1");
    await user.dblClick(screen.getByRole("button", { name: "Sign in" }));

    const pending = screen.getByRole<HTMLButtonElement>("button", {
      name: "Signing in…",
    });
    expect(pending.disabled).toBe(true);
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/wallet"));
    expect(countCalls(fake.calls, "POST /auth/login")).toBe(1);
  });

  it("shows safe errors and lets the user try again", async () => {
    await renderApp(<AuthForm mode={AuthMode.LOGIN} />);
    const user = await fillForm("a@example.test", "wrong-pass-1");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("Email or password is incorrect.");
    expect(document.body.textContent).not.toContain("internal detail");

    fake.isOffline = true;
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(
      await screen.findByText("Unable to connect to the server."),
    ).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
  });

  it("toggles password visibility accessibly", async () => {
    await renderApp(<AuthForm mode={AuthMode.LOGIN} />);
    const user = userEvent.setup();
    const toggle = screen.getByRole("button", { name: "Show password" });
    await user.click(toggle);
    expect(screen.getByLabelText("Password").getAttribute("type")).toBe("text");
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
  });

  describe("protected pages", () => {
    const protectedPage = (
      <>
        <LogoutButton />
        <SessionGate>
          <AccountSummary />
        </SessionGate>
      </>
    );

    it("shows content only after the server confirmed the user", async () => {
      fake.browser.isAccessValid = true;
      await renderApp(protectedPage);
      expect(screen.getByRole("status")).toBeTruthy();
      expect(screen.queryByText(USER.email)).toBeNull();
      expect(await screen.findByText(USER.email)).toBeTruthy();
    });

    it("sends visitors without a session to sign in", async () => {
      fake.server.isRevoked = true;
      await renderApp(protectedPage);
      await waitFor(() =>
        expect(replace).toHaveBeenCalledWith({
          pathname: "/login",
          query: { reason: "required" },
        }),
      );
      expect(screen.queryByText(USER.email)).toBeNull();
    });

    it("offers a retry instead of signing out when the server is unreachable", async () => {
      fake.browser.isAccessValid = true;
      fake.isOffline = true;
      await renderApp(protectedPage);
      const retry = await screen.findByRole("button", { name: "Try again" });
      fake.isOffline = false;
      await userEvent.setup().click(retry);
      expect(await screen.findByText(USER.email)).toBeTruthy();
      expect(replace).not.toHaveBeenCalled();
    });

    it("hides the account and leaves after signing out", async () => {
      fake.browser.isAccessValid = true;
      await renderApp(protectedPage);
      await screen.findByText(USER.email);
      await userEvent
        .setup()
        .click(screen.getByRole("button", { name: "Sign out" }));
      await waitFor(() => expect(replace).toHaveBeenCalledWith("/login"));
      expect(screen.queryByText(USER.email)).toBeNull();
    });
  });
});
