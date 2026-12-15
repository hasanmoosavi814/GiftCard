import {
  HISTORY_DOCS,
  TOP_UP_DOCS,
  TRANSFER_DOCS,
} from "@transactions/utils/transactions-docs.constants";
import { ApiEndpoint } from "@docs/decorators/api-endpoint.decorator";
import { ApiTags } from "@nestjs/swagger";
import { DocsTag } from "@docs/enums/docs-tag.enum";
import { TransactionQueryDto } from "@transactions/dto/transaction-query.dto";
import { Body, Controller, Get, Post } from "@nestjs/common";
import { Query, Res } from "@nestjs/common";
import { CurrentUser, Roles } from "@auth";
import { MONEY_RATE_LIMIT } from "@transactions/utils/transactions.constants";
import { TransactionsRoute } from "@transactions/enums/transactions-route.enum";
import { IdempotencyKey } from "@transactions/decorators/idempotency-key.decorator";
import { presentResult } from "@transactions/helpers/outcome.helper";
import { TransferService } from "@transactions/transfer.service";
import { HistoryService } from "@transactions/history.service";
import { TopUpService } from "@transactions/top-up.service";
import { WalletRoute } from "@wallet";
import { RequestId } from "@common/decorators/request-id.decorator";
import { TransferDto } from "@transactions/dto/transfer.dto";
import { TopUpDto } from "@transactions/dto/top-up.dto";
import { Throttle } from "@nestjs/throttler";
import { Role } from "@generated/prisma/enums";

import type { MoneyReceipt } from "@transactions/types/transactions.types";
import type { HistoryItem } from "@transactions/types/history.types";
import type { Page } from "@common/types/pagination.types";
import type { AuthenticatedUser } from "@giftcard/types";
import type { Response } from "express";

@Roles(Role.USER)
@ApiTags(DocsTag.WALLET)
@Controller(WalletRoute.ROOT)
export class TransactionsController {
  constructor(
    private readonly topUpService: TopUpService,
    private readonly transferService: TransferService,
    private readonly historyService: HistoryService,
  ) {}

  @ApiEndpoint(HISTORY_DOCS)
  @Get(TransactionsRoute.HISTORY)
  listOwn(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: TransactionQueryDto,
  ): Promise<Page<HistoryItem>> {
    return this.historyService.listOwn(user.id, query);
  }

  @Throttle(MONEY_RATE_LIMIT)
  @ApiEndpoint(TOP_UP_DOCS)
  @Post(TransactionsRoute.TOP_UPS)
  async topUp(
    @CurrentUser() user: AuthenticatedUser,
    @IdempotencyKey() idempotencyKey: string,
    @RequestId() requestId: string,
    @Body() { amountMinor }: TopUpDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<MoneyReceipt> {
    const result = await this.topUpService.topUp({
      actorId: user.id,
      idempotencyKey,
      requestId,
      amountMinor,
    });
    return presentResult(response, result);
  }

  @Throttle(MONEY_RATE_LIMIT)
  @ApiEndpoint(TRANSFER_DOCS)
  @Post(TransactionsRoute.TRANSFERS)
  async transfer(
    @CurrentUser() user: AuthenticatedUser,
    @IdempotencyKey() idempotencyKey: string,
    @RequestId() requestId: string,
    @Body() { recipientEmail, amountMinor }: TransferDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<MoneyReceipt> {
    const result = await this.transferService.transfer({
      actorId: user.id,
      actorEmail: user.email,
      idempotencyKey,
      requestId,
      recipientEmail,
      amountMinor,
    });
    return presentResult(response, result);
  }
}
