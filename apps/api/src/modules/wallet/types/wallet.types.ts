import type { Currency } from "@generated/prisma/enums";

export type WalletResponse = { balanceMinor: string; currency: Currency };
