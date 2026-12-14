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
@Controller(AdminRoute.ROOT)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get(AdminRoute.USERS)
  listUsers(
    @CurrentUser() { id: actorId }: AuthenticatedUser,
    @RequestId() requestId: string,
    @Query() query: UserQueryDto,
  ): Promise<Page<DirectoryUser>> {
    return this.adminService.listUsers({ actorId, requestId }, query);
  }

  @Get(AdminRoute.TRANSACTIONS)
  listTransactions(
    @CurrentUser() { id: actorId }: AuthenticatedUser,
    @RequestId() requestId: string,
    @Query() query: TransactionQueryDto,
  ): Promise<Page<LedgerTransaction>> {
    return this.adminService.listTransactions({ actorId, requestId }, query);
  }
}
