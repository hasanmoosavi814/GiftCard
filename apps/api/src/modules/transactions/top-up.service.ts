import { MAX_DAILY_TOP_UP_MINOR_UNITS } from "@transactions/utils/transactions.constants";
import { MAX_TOP_UP_MINOR_UNITS } from "@transactions/utils/transactions.constants";
import { MoneyOperation, SystemAccount } from "@generated/prisma/enums";
import { serializeMinorUnits } from "@common/helpers/minor-units.helper";
import { IdempotencyService } from "@transactions/idempotency.service";
import { TransactionStatus } from "@transactions/enums/transaction-status.enum";
import { OperationOutcome } from "@transactions/enums/operation-outcome.enum";
import { rejectOperation } from "@transactions/helpers/outcome.helper";
import { sumTodaysTopUps } from "@transactions/helpers/wallet-lock.helper";
import { parseMinorUnits } from "@common/helpers/minor-units.helper";
import { MAX_MINOR_UNITS } from "@common/utils/money.constants";
import { lockOwnWallet } from "@transactions/helpers/wallet-lock.helper";
import { ConfigService } from "@nestjs/config";
import { Injectable } from "@nestjs/common";
import { ErrorCode } from "@common/enums/error-code.enum";
import { ConfigKey } from "@config/enums/config-key.enum";
import { AppError } from "@common/errors/app.error";

import type { LockedWallet } from "@transactions/types/transactions.types";
import type { MoneyOutcome } from "@transactions/types/transactions.types";
import type { MoneyResult } from "@transactions/types/transactions.types";
import type { TopUpCommand } from "@transactions/types/transactions.types";
import type { AppConfig } from "@config/types/config.types";
import type { Prisma } from "@generated/prisma/client";

@Injectable()
export class TopUpService {
  private readonly isEnabled: boolean;

  constructor(
    private readonly idempotencyService: IdempotencyService,
    configService: ConfigService,
  ) {
    this.isEnabled = configService.getOrThrow<AppConfig>(
      ConfigKey.APP,
    ).demoTopUpEnabled;
  }

  async topUp(command: TopUpCommand): Promise<MoneyResult> {
    if (!this.isEnabled) throw new AppError(ErrorCode.DEMO_DISABLED);

    const { actorId, idempotencyKey, requestId, amountMinor } = command;
    const amount = parseMinorUnits(amountMinor);
    if (amount === null) throw new AppError(ErrorCode.INVALID_AMOUNT);

    return this.idempotencyService.execute(
      {
        actorId,
        idempotencyKey,
        requestId,
        operation: MoneyOperation.TOP_UP,
        payload: { amountMinor },
      },
      (transaction) => this.creditOwnWallet(transaction, actorId, amount),
    );
  }

  private async creditOwnWallet(
    transaction: Prisma.TransactionClient,
    actorId: string,
    amount: bigint,
  ): Promise<MoneyOutcome> {
    const wallet = await lockOwnWallet(transaction, actorId);
    if (!wallet) throw new AppError(ErrorCode.NOT_FOUND);

    const { occurredAt, total } = await sumTodaysTopUps(transaction, wallet.id);
    if (
      amount > MAX_TOP_UP_MINOR_UNITS ||
      total + amount > MAX_DAILY_TOP_UP_MINOR_UNITS ||
      wallet.balance + amount > MAX_MINOR_UNITS
    )
      return rejectOperation(ErrorCode.LIMIT_EXCEEDED);

    return this.postTopUp(transaction, wallet, amount, occurredAt);
  }

  private async postTopUp(
    transaction: Prisma.TransactionClient,
    wallet: LockedWallet,
    amount: bigint,
    occurredAt: Date,
  ): Promise<MoneyOutcome> {
    const { balance: balanceAfter } = await transaction.wallet.update({
      where: { id: wallet.id },
      data: { balance: { increment: amount } },
      select: { balance: true },
    });
    const posted = await transaction.financialTransaction.create({
      data: {
        type: MoneyOperation.TOP_UP,
        destinationWalletId: wallet.id,
        amount,
        currency: wallet.currency,
        createdAt: occurredAt,
        ledgerEntries: {
          create: [
            {
              walletId: wallet.id,
              amount,
              balanceAfter,
              createdAt: occurredAt,
            },
            {
              systemAccount: SystemAccount.DEMO_ISSUANCE,
              amount: -amount,
              createdAt: occurredAt,
            },
          ],
        },
      },
      select: { id: true },
    });

    return {
      outcome: OperationOutcome.COMPLETED,
      receipt: {
        transactionId: posted.id,
        amountMinor: serializeMinorUnits(amount),
        currency: wallet.currency,
        status: TransactionStatus.COMPLETED,
      },
    };
  }
}
