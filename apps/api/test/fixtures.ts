import { randomUUID } from "node:crypto";

import type { PrismaService } from "@database/prisma.service";

export const createWallet = async (prisma: PrismaService, balance = 0n) => {
  const user = await prisma.user.create({
    data: {
      email: `${randomUUID()}@example.test`,
      passwordHash: "not-a-real-hash",
      wallet: { create: { balance } },
    },
    select: { id: true, email: true, wallet: { select: { id: true } } },
  });
  if (!user.wallet) throw new Error("Fixture wallet was not created.");

  return { userId: user.id, email: user.email, walletId: user.wallet.id };
};

export const postTopUp = (
  prisma: PrismaService,
  walletId: string,
  amount: bigint,
  createdAt = new Date(),
) =>
  prisma.financialTransaction.create({
    data: {
      type: "TOP_UP",
      destinationWalletId: walletId,
      amount,
      createdAt,
      ledgerEntries: {
        create: [
          { walletId, amount, balanceAfter: amount },
          { systemAccount: "DEMO_ISSUANCE", amount: -amount },
        ],
      },
    },
    select: { id: true },
  });
