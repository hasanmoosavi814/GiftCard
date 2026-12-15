import { MONEY_TRANSACTION_OPTIONS } from "@transactions/utils/transactions.constants";
import { describeMoneyRequest } from "@transactions/helpers/outcome.helper";
import { describeErrorSafely } from "@common/helpers/error.helper";
import { LogEvent } from "@common/enums/log-event.enum";
import { isRetryableDatabaseError } from "@common/helpers/error.helper";
import { isTransactionConflict } from "@common/helpers/error.helper";
import { MAX_MONEY_ATTEMPTS } from "@transactions/utils/transactions.constants";
import { waitBeforeRetry } from "@transactions/helpers/retry.helper";
import { MONEY_LOCK_TIMEOUT } from "@transactions/utils/transactions.constants";
import { storedOutcomeSchema } from "@transactions/schemas/idempotency.schema";
import { getTransactionId } from "@transactions/helpers/outcome.helper";
import { getOutcomeStatus } from "@transactions/helpers/outcome.helper";
import { OperationOutcome } from "@transactions/enums/operation-outcome.enum";
import { PrismaService } from "@database/prisma.service";
import { AuditOutcome } from "@generated/prisma/enums";
import { hashRequest } from "@transactions/helpers/outcome.helper";
import { Injectable, Logger } from "@nestjs/common";
import { ErrorCode } from "@common/enums/error-code.enum";
import { AppError } from "@common/errors/app.error";

import type { MoneyOutcome } from "@transactions/types/transactions.types";
import type { MoneyRequest } from "@transactions/types/transactions.types";
import type { MoneyResult } from "@transactions/types/transactions.types";
import type { MoneyWork } from "@transactions/types/transactions.types";
import type { Prisma } from "@generated/prisma/client";

@Injectable()
export class IdempotencyService {
  private readonly logger = new Logger(IdempotencyService.name);

  constructor(private readonly prismaService: PrismaService) {}

  async execute(request: MoneyRequest, work: MoneyWork): Promise<MoneyResult> {
    try {
      return await this.runWithRetries(request, work);
    } catch (error) {
      if (error instanceof AppError) throw error;

      this.logger.error(
        LogEvent.MONEY_ROLLED_BACK,
        describeMoneyRequest(request, { error: describeErrorSafely(error) }),
      );
      if (isRetryableDatabaseError(error))
        throw new AppError(ErrorCode.RETRY_LATER, error);
      throw error;
    }
  }

  private async runWithRetries(
    request: MoneyRequest,
    work: MoneyWork,
    attempt = 1,
  ): Promise<MoneyResult> {
    try {
      return await this.prismaService.$transaction(
        (transaction) => this.claimAndRun(transaction, request, work),
        MONEY_TRANSACTION_OPTIONS,
      );
    } catch (error) {
      if (attempt >= MAX_MONEY_ATTEMPTS || !isTransactionConflict(error))
        throw error;
    }

    this.logger.warn(
      LogEvent.MONEY_CONFLICT_RETRIED,
      describeMoneyRequest(request, { attempt }),
    );
    await waitBeforeRetry(attempt);
    return this.runWithRetries(request, work, attempt + 1);
  }

  private async claimAndRun(
    transaction: Prisma.TransactionClient,
    request: MoneyRequest,
    work: MoneyWork,
  ): Promise<MoneyResult> {
    await transaction.$executeRaw`SELECT set_config('lock_timeout', ${MONEY_LOCK_TIMEOUT}, true)`;

    const { actorId, operation, idempotencyKey: key } = request;
    const requestHash = hashRequest(request);
    const { count } = await transaction.idempotencyRecord.createMany({
      data: [{ actorId, operation, key, requestHash }],
      skipDuplicates: true,
    });
    if (count === 0) return this.replay(transaction, request, requestHash);

    const result = await work(transaction);
    await this.recordOutcome(transaction, request, result);
    return { ...result, isReplay: false };
  }

  private async replay(
    transaction: Prisma.TransactionClient,
    { actorId, operation, idempotencyKey: key }: MoneyRequest,
    requestHash: string,
  ): Promise<MoneyResult> {
    const record = await transaction.idempotencyRecord.findUniqueOrThrow({
      where: { actorId_operation_key: { actorId, operation, key } },
      select: { requestHash: true, responseBody: true },
    });
    if (record.requestHash !== requestHash)
      throw new AppError(ErrorCode.IDEMPOTENCY_CONFLICT);

    return {
      ...storedOutcomeSchema.parse(record.responseBody),
      isReplay: true,
    };
  }

  private async recordOutcome(
    transaction: Prisma.TransactionClient,
    { actorId, operation, idempotencyKey: key, requestId }: MoneyRequest,
    result: MoneyOutcome,
  ): Promise<void> {
    const transactionId = getTransactionId(result);

    await transaction.auditEvent.create({
      data: {
        actorId,
        operation,
        requestId,
        transactionId,
        outcome:
          result.outcome === OperationOutcome.COMPLETED
            ? AuditOutcome.SUCCESS
            : AuditOutcome.REJECTED,
      },
      select: { id: true },
    });
    await transaction.idempotencyRecord.update({
      where: { actorId_operation_key: { actorId, operation, key } },
      data: {
        transactionId,
        responseStatus: getOutcomeStatus(result),
        responseBody: result,
      },
      select: { id: true },
    });
  }
}
