import { randomUUID } from "node:crypto";

import type { PrismaClient } from "@generated/prisma/client";

import { type BrowserClient, registerClient } from "./browser-client";

export type WalletOwner = {
  client: BrowserClient;
  userId: string;
  walletId: string;
  email: string;
};

export const topUp = (
  client: BrowserClient,
  amountMinor: unknown,
  key: string = randomUUID(),
) => client.post("/wallet/topups", { amountMinor }, { "Idempotency-Key": key });

export const transfer = (
  client: BrowserClient,
  recipientEmail: unknown,
  amountMinor: unknown,
  key: string = randomUUID(),
) =>
  client.post(
    "/wallet/transfers",
    { recipientEmail, amountMinor },
    { "Idempotency-Key": key },
  );

export const openWallet = async (
  prisma: PrismaClient,
  url: string,
  amountMinor?: string,
): Promise<WalletOwner> => {
  const { client, userId } = await registerClient(url);
  const { id, user } = await prisma.wallet.findUniqueOrThrow({
    where: { userId },
    select: { id: true, user: { select: { email: true } } },
  });
  if (amountMinor) {
    const { status } = await topUp(client, amountMinor);
    if (status !== 201) throw new Error(`Funding failed with ${status}.`);
  }

  return { client, userId, walletId: id, email: user.email };
};
