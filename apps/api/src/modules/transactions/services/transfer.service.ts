import { MoneyOperation, UserStatus } from "@generated/prisma/enums";
import { IdempotencyService } from "@transactions/services/idempotency.service";
import { readDatabaseTime } from "@transactions/helpers/wallet-lock.helper";
import { postTransaction } from "@transactions/helpers/posting.helper";
import { rejectOperation } from "@transactions/helpers/outcome.helper";
import { parseMinorUnits } from "@common/helpers/minor-units.helper";
import { MAX_MINOR_UNITS } from "@common/utils/money.constants";
import { creditWallet } from "@transactions/helpers/posting.helper";
import { debitWallet } from "@transactions/helpers/posting.helper";
import { lockWallets } from "@transactions/helpers/wallet-lock.helper";
import { Injectable } from "@nestjs/common";
import { ErrorCode } from "@common/enums/error-code.enum";
import { AppError } from "@common/errors/app.error";

import type { TransferCommand } from "@transactions/types/transactions.types";
import type { TransferWallets } from "@transactions/types/transactions.types";
import type { MoneyOutcome } from "@transactions/types/transactions.types";
import type { MoneyResult } from "@transactions/types/transactions.types";
import type { Prisma } from "@generated/prisma/client";

@Injectable()
export class TransferService {
  constructor(private readonly idempotencyService: IdempotencyService) {}

  async transfer(command: TransferCommand): Promise<MoneyResult> {
    const { actorId, idempotencyKey, requestId } = command;
    const { actorEmail, recipientEmail, amountMinor } = command;
    const amount = parseMinorUnits(amountMinor);
    if (amount === null) throw new AppError(ErrorCode.INVALID_AMOUNT);
    if (recipientEmail === actorEmail)
      throw new AppError(ErrorCode.SELF_TRANSFER);

    return this.idempotencyService.execute(
      {
        actorId,
        idempotencyKey,
        requestId,
        operation: MoneyOperation.TRANSFER,
        payload: { recipientEmail, amountMinor },
      },
      (transaction) =>
        this.moveFunds(transaction, actorId, recipientEmail, amount),
    );
  }

  private async moveFunds(
    transaction: Prisma.TransactionClient,
    actorId: string,
    recipientEmail: string,
    amount: bigint,
  ): Promise<MoneyOutcome> {
    const wallets = await this.lockBoth(transaction, actorId, recipientEmail);
    if (!wallets || wallets.sender.currency !== wallets.recipient.currency)
      return rejectOperation(ErrorCode.RECIPIENT_UNAVAILABLE);

    const { sender, recipient } = wallets;
    if (sender.balance < amount)
      return rejectOperation(ErrorCode.INSUFFICIENT_FUNDS);
    if (recipient.balance + amount > MAX_MINOR_UNITS)
      return rejectOperation(ErrorCode.BALANCE_LIMIT);

    const occurredAt = await readDatabaseTime(transaction);
    const debit = await debitWallet(transaction, sender, amount);
    const credit = await creditWallet(transaction, recipient, amount);
    return postTransaction(transaction, {
      type: MoneyOperation.TRANSFER,
      sourceWalletId: sender.id,
      destinationWalletId: recipient.id,
      amount,
      currency: sender.currency,
      occurredAt,
      legs: [debit, credit],
    });
  }

  private async lockBoth(
    transaction: Prisma.TransactionClient,
    actorId: string,
    recipientEmail: string,
  ): Promise<TransferWallets | null> {
    const recipientUser = await transaction.user.findUnique({
      where: { email: recipientEmail, status: UserStatus.ACTIVE },
      select: { id: true },
    });
    if (!recipientUser) return null;

    const wallets = await lockWallets(transaction, [actorId, recipientUser.id]);
    const sender = wallets.find(({ userId }) => userId === actorId);
    const recipient = wallets.find(({ userId }) => userId === recipientUser.id);
    if (!sender) throw new AppError(ErrorCode.NOT_FOUND);

    return recipient ? { sender, recipient } : null;
  }
}
