import {
  LIST_USERS_DOCS,
  LIST_TRANSACTIONS_DOCS,
} from "@admin/utils/admin-docs.constants";
import { ApiEndpoint } from "@docs/decorators/api-endpoint.decorator";
import { ApiTags } from "@nestjs/swagger";
import { DocsTag } from "@docs/enums/docs-tag.enum";
import { Controller, Get, Query } from "@nestjs/common";
import { CurrentUser, Roles } from "@auth";
import { TransactionQueryDto } from "@transactions";
import { AdminService } from "@admin/admin.service";
import { UserQueryDto } from "@admin/dto/user-query.dto";
import { AdminRoute } from "@admin/enums/admin-route.enum";
import { RequestId } from "@common/decorators/request-id.decorator";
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
