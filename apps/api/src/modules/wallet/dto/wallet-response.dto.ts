import { ApiAmount, ApiCurrency } from "@docs/decorators/api-fields.decorator";

import type { WalletResponse } from "@wallet/types/wallet.types";
import type { Currency } from "@generated/prisma/enums";

export class WalletDto implements WalletResponse {
  @ApiAmount("Balance in minor units.")
  balanceMinor: string;

  @ApiCurrency()
  currency: Currency;
}
