import { DIRECTORY_USER_SELECT } from "@admin/utils/admin.constants";
import { presentDirectoryUser } from "@admin/helpers/directory.helper";
import { AdminOperation } from "@admin/enums/admin-operation.enum";
import { HistoryService } from "@transactions";
import { PrismaService } from "@database/prisma.service";
import { readPageQuery } from "@common/helpers/pagination.helper";
import { NEWEST_FIRST } from "@common/utils/pagination.constants";
import { AuditOutcome } from "@generated/prisma/enums";
import { Injectable, Logger } from "@nestjs/common";
import { LogEvent } from "@common/enums/log-event.enum";
import { buildPage } from "@common/helpers/pagination.helper";

import type { LedgerTransaction, TransactionQueryDto } from "@transactions";
import type { DirectoryUser } from "@admin/types/admin.types";
import type { UserQueryDto } from "@admin/dto/user-query.dto";
import type { AdminReader } from "@admin/types/admin.types";
import type { Page } from "@common/types/pagination.types";

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    private readonly prismaService: PrismaService,
    private readonly historyService: HistoryService,
  ) {}

  async listUsers(
    reader: AdminReader,
    query: UserQueryDto,
  ): Promise<Page<DirectoryUser>> {
    const { limit, createdAt, after } = readPageQuery(query);
    const users = await this.prismaService.user.findMany({
      where: { status: query.status, createdAt, AND: [after] },
      orderBy: NEWEST_FIRST,
      take: limit + 1,
      select: DIRECTORY_USER_SELECT,
    });

    await this.recordRead(reader, AdminOperation.LIST_USERS);
    return buildPage(users, limit, presentDirectoryUser);
  }

  async listTransactions(
    reader: AdminReader,
    query: TransactionQueryDto,
  ): Promise<Page<LedgerTransaction>> {
    const page = await this.historyService.listAll(query);

    await this.recordRead(reader, AdminOperation.LIST_TRANSACTIONS);
    return page;
  }

  private async recordRead(
    { actorId, requestId }: AdminReader,
    operation: AdminOperation,
  ): Promise<void> {
    await this.prismaService.auditEvent.create({
      data: { actorId, requestId, operation, outcome: AuditOutcome.SUCCESS },
      select: { id: true },
    });
    this.logger.log(LogEvent.ADMIN_READ, { actorId, requestId, operation });
  }
}
