import { OWN_WALLET_DOCS } from "@wallet/utils/wallet-docs.constants";
import { ApiEndpoint } from "@docs/decorators/api-endpoint.decorator";
import { ApiTags } from "@nestjs/swagger";
import { DocsTag } from "@docs/enums/docs-tag.enum";
import { CurrentUser, Roles } from "@auth";
import { Controller, Get } from "@nestjs/common";
import { WalletService } from "@wallet/wallet.service";
import { WalletRoute } from "@wallet/enums/wallet-route.enum";
import { Role } from "@generated/prisma/enums";

import type { AuthenticatedUser } from "@giftcard/types";
import type { WalletResponse } from "@wallet/types/wallet.types";

@Roles(Role.USER)
@ApiTags(DocsTag.WALLET)
@Controller(WalletRoute.ROOT)
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @ApiEndpoint(OWN_WALLET_DOCS)
  @Get()
  findOwn(@CurrentUser() user: AuthenticatedUser): Promise<WalletResponse> {
    return this.walletService.findOwn(user.id);
  }
}
