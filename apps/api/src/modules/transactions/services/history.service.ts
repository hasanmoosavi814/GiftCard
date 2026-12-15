import { TRANSACTION_RECORD_SELECT } from "@transactions/utils/history.constants";
import { presentLedgerTransaction } from "@transactions/helpers/history.helper";
import { presentOwnTransaction } from "@transactions/helpers/history.helper";
import { selectTransactions } from "@transactions/helpers/history.helper";
import { compareNewestFirst } from "@common/helpers/pagination.helper";
import { PrismaService } from "@database/prisma.service";
import { NEWEST_FIRST } from "@common/utils/pagination.constants";
import { Injectable } from "@nestjs/common";
import { ErrorCode } from "@common/enums/error-code.enum";
import { buildPage } from "@common/helpers/pagination.helper";
import { AppError } from "@common/errors/app.error";

import type { TransactionQueryDto } from "@transactions/dto/transaction-query.dto";
import type { TransactionRecord } from "@transactions/types/history.types";
import type { LedgerTransaction } from "@transactions/types/history.types";
import type { HistoryItem } from "@transactions/types/history.types";
import type { Prisma } from "@generated/prisma/client";
import type { Page } from "@common/types/pagination.types";

@Injectable()
export class HistoryService {
  constructor(private readonly prismaService: PrismaService) {}

  async listOwn(
    userId: string,
    query: TransactionQueryDto,
  ): Promise<Page<HistoryItem>> {
    const { limit, where } = selectTransactions(query);
    const wallet = await this.prismaService.wallet.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!wallet) throw new AppError(ErrorCode.NOT_FOUND);

    const [outgoing, incoming] = await Promise.all([
      this.findNewest({ ...where, sourceWalletId: wallet.id }, limit),
      this.findNewest({ ...where, destinationWalletId: wallet.id }, limit),
    ]);
    return buildPage(
      [...outgoing, ...incoming].sort(compareNewestFirst),
      limit,
      presentOwnTransaction(wallet.id),
    );
  }

  async listAll(query: TransactionQueryDto): Promise<Page<LedgerTransaction>> {
    const { limit, where } = selectTransactions(query);
    const records = await this.findNewest(where, limit);
    return buildPage(records, limit, presentLedgerTransaction);
  }

  private findNewest(
    where: Prisma.FinancialTransactionWhereInput,
    limit: number,
  ): Promise<TransactionRecord[]> {
    return this.prismaService.financialTransaction.findMany({
      where,
      orderBy: NEWEST_FIRST,
      take: limit + 1,
      select: TRANSACTION_RECORD_SELECT,
    });
  }
}
