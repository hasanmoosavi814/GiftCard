import { CurrentUser, Roles } from "@auth";
import { Controller, Get } from "@nestjs/common";
import { WalletService } from "@wallet/wallet.service";
import { WalletRoute } from "@wallet/enums/wallet-route.enum";
import { Role } from "@generated/prisma/enums";

import type { AuthenticatedUser } from "@giftcard/types";
import type { WalletResponse } from "@wallet/types/wallet.types";

@Roles(Role.USER)
@Controller(WalletRoute.ROOT)
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get()
  findOwn(@CurrentUser() user: AuthenticatedUser): Promise<WalletResponse> {
    return this.walletService.findOwn(user.id);
  }
}
