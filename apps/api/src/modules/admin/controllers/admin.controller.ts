import { LIST_TRANSACTIONS_DOCS } from "@admin/utils/admin-docs.constants";
import { Controller, Get, Query } from "@nestjs/common";
import { TransactionQueryDto } from "@transactions";
import { CurrentUser, Roles } from "@auth";
import { LIST_USERS_DOCS } from "@admin/utils/admin-docs.constants";
import { UserQueryDto } from "@admin/dto/user-query.dto";
import { AdminService } from "@admin/services/admin.service";
import { ApiEndpoint } from "@docs/decorators/api-endpoint.decorator";
import { AdminRoute } from "@admin/enums/admin-route.enum";
import { RequestId } from "@common/decorators/request-id.decorator";
import { ApiTags } from "@nestjs/swagger";
import { DocsTag } from "@docs/enums/docs-tag.enum";
import { Role } from "@generated/prisma/enums";

import type { AuthenticatedUser } from "@giftcard/types";
import type { LedgerTransaction } from "@transactions";
import type { DirectoryUser } from "@admin/types/admin.types";
import type { Page } from "@common/types/pagination.types";

@Roles(Role.ADMIN)
@ApiTags(DocsTag.ADMIN)
@Controller(AdminRoute.ROOT)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @ApiEndpoint(LIST_USERS_DOCS)
  @Get(AdminRoute.USERS)
  listUsers(
    @CurrentUser() { id: actorId }: AuthenticatedUser,
    @RequestId() requestId: string,
    @Query() query: UserQueryDto,
  ): Promise<Page<DirectoryUser>> {
    return this.adminService.listUsers({ actorId, requestId }, query);
  }

  @ApiEndpoint(LIST_TRANSACTIONS_DOCS)
  @Get(AdminRoute.TRANSACTIONS)
  listTransactions(
    @CurrentUser() { id: actorId }: AuthenticatedUser,
    @RequestId() requestId: string,
    @Query() query: TransactionQueryDto,
  ): Promise<Page<LedgerTransaction>> {
    return this.adminService.listTransactions({ actorId, requestId }, query);
  }
}
