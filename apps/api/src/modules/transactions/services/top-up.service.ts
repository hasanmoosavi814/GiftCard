import { MoneyOperation, SystemAccount } from "@generated/prisma/enums";
import { MAX_DAILY_TOP_UP_MINOR_UNITS } from "@transactions/utils/transactions.constants";
import { MAX_TOP_UP_MINOR_UNITS } from "@transactions/utils/transactions.constants";
import { IdempotencyService } from "@transactions/services/idempotency.service";
import { postTransaction } from "@transactions/helpers/posting.helper";
import { rejectOperation } from "@transactions/helpers/outcome.helper";
import { sumTodaysTopUps } from "@transactions/helpers/wallet-lock.helper";
import { parseMinorUnits } from "@common/helpers/minor-units.helper";
import { MAX_MINOR_UNITS } from "@common/utils/money.constants";
import { ConfigService } from "@nestjs/config";
import { creditWallet } from "@transactions/helpers/posting.helper";
import { lockWallets } from "@transactions/helpers/wallet-lock.helper";
import { Injectable } from "@nestjs/common";
import { ErrorCode } from "@common/enums/error-code.enum";
import { ConfigKey } from "@config/enums/config-key.enum";
import { AppError } from "@common/errors/app.error";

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
    const [wallet] = await lockWallets(transaction, [actorId]);
    if (!wallet) throw new AppError(ErrorCode.NOT_FOUND);

    const { occurredAt, total } = await sumTodaysTopUps(transaction, wallet.id);
    if (
      amount > MAX_TOP_UP_MINOR_UNITS ||
      total + amount > MAX_DAILY_TOP_UP_MINOR_UNITS ||
      wallet.balance + amount > MAX_MINOR_UNITS
    )
      return rejectOperation(ErrorCode.LIMIT_EXCEEDED);

    const credit = await creditWallet(transaction, wallet, amount);
    return postTransaction(transaction, {
      type: MoneyOperation.TOP_UP,
      destinationWalletId: wallet.id,
      amount,
      currency: wallet.currency,
      occurredAt,
      legs: [
        credit,
        { systemAccount: SystemAccount.DEMO_ISSUANCE, amount: -amount },
      ],
    });
  }
}
