import { CurrentUser, Roles } from "@auth";
import { OWN_WALLET_DOCS } from "@wallet/utils/wallet-docs.constants";
import { Controller, Get } from "@nestjs/common";
import { WalletService } from "@wallet/services/wallet.service";
import { WalletRoute } from "@wallet/enums/wallet-route.enum";
import { ApiEndpoint } from "@docs/decorators/api-endpoint.decorator";
import { DocsTag } from "@docs/enums/docs-tag.enum";
import { ApiTags } from "@nestjs/swagger";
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
