import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LogoutButton } from "@components/logout-button";
import { SessionGate } from "@components/session-gate";
import { WalletDashboard } from "@components/wallet-dashboard";

import { createFakeApi, installLocks, OTHER_EMAIL, USER } from "./fake-api";
import { renderApp } from "./render-app";

vi.mock("@i18n/navigation", () => {
  const router = { replace: vi.fn() };
  return { useRouter: () => router };
});

const page = (
  <>
    <LogoutButton />
    <SessionGate>
      <WalletDashboard />
    </SessionGate>
  </>
);

const region = (name: string) => screen.getByRole("region", { name });

describe("wallet dashboard", () => {
  let fake: ReturnType<typeof createFakeApi>;
  let user: ReturnType<typeof userEvent.setup>;

  beforeEach(async () => {
    sessionStorage.clear();
    installLocks();
    fake = createFakeApi();
    fake.browser.isAccessValid = true;
    user = userEvent.setup();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  const open = async (locale: "en" | "ar" = "en") => {
    const rendered = await renderApp(page, locale);
    await screen.findByRole("region", {
      name: rendered.messages.wallet.balance.title,
    });
    return rendered;
  };

  const topUp = async (amount: string) => {
    const panel = region("Add DEMO funds");
    await user.type(within(panel).getByLabelText("Amount"), amount);
    await user.click(within(panel).getByRole("button", { name: "Add funds" }));
  };

  const reviewTransfer = async (recipient: string, amount: string) => {
    const panel = region("Send DEMO funds");
    await user.type(within(panel).getByLabelText("Recipient email"), recipient);
    await user.type(within(panel).getByLabelText("Amount"), amount);
    await user.click(
      within(panel).getByRole("button", { name: "Review transfer" }),
    );
  };

  it("tops up and shows the server receipt, balance and history", async () => {
    await open();
    await topUp("100");

    expect(
      await screen.findByText("\u2066100.00 DEMO\u2069 added to your wallet."),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "Transaction ID: \u206600000000-0000-4000-8000-000000000001\u2069",
      ),
    ).toBeTruthy();
    expect(
      await within(region("Balance")).findByText("\u2066100.00 DEMO\u2069"),
    ).toBeTruthy();
    expect(
      await within(region("History")).findByText("+\u2066100.00 DEMO\u2069"),
    ).toBeTruthy();
  });

  it("sends a double click as one request with one key", async () => {
    await open();
    const panel = region("Add DEMO funds");
    await user.type(within(panel).getByLabelText("Amount"), "5");
    await user.dblClick(
      within(panel).getByRole("button", { name: "Add funds" }),
    );

    await screen.findByText("\u20665.00 DEMO\u2069 added to your wallet.");
    expect(fake.wallet.keys).toHaveLength(1);
    expect(fake.wallet.entries).toHaveLength(1);
  });

  it("retries a lost response with the same key and moves money once", async () => {
    await open();
    fake.wallet.isNextResponseLost = true;
    await topUp("100");

    expect(
      await screen.findByText("We could not confirm the result"),
    ).toBeTruthy();
    expect(
      screen.getByText("Adding \u2066100.00 DEMO\u2069 to your wallet."),
    ).toBeTruthy();
    expect(
      within(region("Add DEMO funds")).queryByLabelText("Amount"),
    ).toBeNull();

    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(
      await screen.findByText(
        "This request had already been carried out. Nothing was charged twice.",
      ),
    ).toBeTruthy();
    const [firstKey, retryKey] = fake.wallet.keys;
    expect(retryKey).toBe(firstKey);
    expect(fake.wallet.entries).toHaveLength(1);
    expect(fake.wallet.balance).toBe(BigInt(10000));
    expect(sessionStorage.length).toBe(0);
  });

  it("offers the same pending request again after a reload", async () => {
    await open();
    fake.wallet.isNextResponseLost = true;
    await topUp("100");
    await screen.findByText("We could not confirm the result");
    cleanup();

    await open();
    expect(
      await screen.findByText("Adding \u2066100.00 DEMO\u2069 to your wallet."),
    ).toBeTruthy();
    expect(fake.wallet.keys).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: "Retry" }));

    await screen.findByText("\u2066100.00 DEMO\u2069 added to your wallet.");
    expect(new Set(fake.wallet.keys).size).toBe(1);
    expect(fake.wallet.entries).toHaveLength(1);
  });

  it("does not resend or create a key on its own after a lost response", async () => {
    await open();
    fake.wallet.isNextResponseLost = true;
    await topUp("100");
    await screen.findByText("We could not confirm the result");
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(fake.wallet.keys).toHaveLength(1);
  });

  it("reviews a transfer, then shows the server balance", async () => {
    await open();
    await topUp("100");
    await screen.findByText("\u2066100.00 DEMO\u2069 added to your wallet.");
    await reviewTransfer(OTHER_EMAIL, "80");

    const review = screen.getByRole("group", {
      name: "Check the transfer before sending it",
    });
    expect(within(review).getByText(OTHER_EMAIL)).toBeTruthy();
    expect(within(review).getByText("\u206680.00 DEMO\u2069")).toBeTruthy();
    expect(document.activeElement).toBe(review);
    expect(fake.wallet.keys).toHaveLength(1);

    await user.click(within(review).getByRole("button", { name: "Send now" }));
    expect(
      await screen.findByText("\u206680.00 DEMO\u2069 sent."),
    ).toBeTruthy();
    expect(
      await within(region("Balance")).findByText("\u206620.00 DEMO\u2069"),
    ).toBeTruthy();
    expect(
      await within(region("History")).findByText("−\u206680.00 DEMO\u2069"),
    ).toBeTruthy();
  });

  it("reports insufficient funds without claiming success", async () => {
    await open();
    await reviewTransfer(OTHER_EMAIL, "80");
    await user.click(screen.getByRole("button", { name: "Send now" }));

    expect(
      await screen.findByText("Your balance is too low for this amount."),
    ).toBeTruthy();
    expect(screen.queryByText("\u206680.00 DEMO\u2069 sent.")).toBeNull();
    expect(screen.queryByText("We could not confirm the result")).toBeNull();
    expect(
      within(region("Send DEMO funds")).getByLabelText<HTMLInputElement>(
        "Amount",
      ).value,
    ).toBe("80");
    expect(sessionStorage.length).toBe(0);
  });

  it("stops a transfer to yourself before sending it", async () => {
    await open();
    await reviewTransfer(USER.email, "1");

    expect(
      await screen.findByText(
        "You cannot send funds to yourself. Enter another user's email.",
      ),
    ).toBeTruthy();
    expect(fake.wallet.keys).toHaveLength(0);
  });

  it("explains an invalid amount next to the field", async () => {
    await open();
    await topUp("1.234");

    const field = within(region("Add DEMO funds")).getByLabelText("Amount");
    expect(
      await screen.findByText(
        "Enter an amount such as 25 or 25.50, with at most two decimals.",
      ),
    ).toBeTruthy();
    expect(field.getAttribute("aria-invalid")).toBe("true");
    expect(fake.wallet.keys).toHaveLength(0);
  });

  it("shows an empty history, recovers from an error and pages", async () => {
    fake.wallet.historyFailures = 1;
    await open();
    const history = region("History");
    await user.click(
      await within(history).findByRole("button", { name: "Try again" }),
    );
    expect(
      await within(history).findByText("No transactions yet"),
    ).toBeTruthy();

    for (const amount of ["1", "2", "3"]) {
      await topUp(amount);
      await screen.findByText(
        `\u2066${amount}.00 DEMO\u2069 added to your wallet.`,
      );
    }
    await within(history).findByText("+\u20663.00 DEMO\u2069");
    expect(within(history).getAllByRole("listitem")).toHaveLength(2);
    await user.click(
      within(history).getByRole("button", { name: "Show more" }),
    );
    await waitFor(() =>
      expect(within(history).getAllByRole("listitem")).toHaveLength(3),
    );
    expect(
      within(history).queryByRole("button", { name: "Show more" }),
    ).toBeNull();
  });

  it("forgets pending requests when signing out", async () => {
    await open();
    fake.wallet.isNextResponseLost = true;
    await topUp("100");
    await screen.findByText("We could not confirm the result");
    expect(sessionStorage.length).toBe(1);

    await user.click(screen.getByRole("button", { name: "Sign out" }));
    await waitFor(() => expect(sessionStorage.length).toBe(0));
  });

  it("works in Arabic with Arabic digits", async () => {
    const { messages } = await open("ar");
    const panel = region(messages.wallet.topUp.title);
    await user.type(
      within(panel).getByLabelText(messages.wallet.topUp.amount),
      "١٠٠٫٥",
    );
    await user.click(
      within(panel).getByRole("button", { name: messages.wallet.topUp.submit }),
    );

    await waitFor(() => expect(fake.wallet.balance).toBe(BigInt(10050)));
    const amount = `\u2066${new Intl.NumberFormat("ar", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format("100.50")} DEMO\u2069`;
    expect(
      await within(region(messages.wallet.balance.title)).findByText(amount),
    ).toBeTruthy();
  });
});
