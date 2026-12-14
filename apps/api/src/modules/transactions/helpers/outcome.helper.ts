import { OperationOutcome } from "@transactions/enums/operation-outcome.enum";
import { createHash } from "node:crypto";
import { HttpHeader } from "@common/enums/http-header.enum";
import { HttpStatus } from "@nestjs/common";
import { AppError } from "@common/errors/app.error";

import type { MoneyOutcome } from "@transactions/types/transactions.types";
import type { MoneyReceipt } from "@transactions/types/transactions.types";
import type { MoneyRequest } from "@transactions/types/transactions.types";
import type { MoneyResult } from "@transactions/types/transactions.types";
import type { ErrorCode } from "@common/enums/error-code.enum";
import type { Response } from "express";

export const hashRequest = ({ operation, payload }: MoneyRequest): string => {
  const fields = Object.entries(payload).sort(([first], [second]) =>
    first < second ? -1 : 1,
  );
  return createHash("sha256")
    .update(JSON.stringify([operation, fields]))
    .digest("hex");
};

export const rejectOperation = (code: ErrorCode): MoneyOutcome => ({
  outcome: OperationOutcome.REJECTED,
  code,
});

export const getOutcomeStatus = (result: MoneyOutcome): number =>
  result.outcome === OperationOutcome.COMPLETED
    ? HttpStatus.CREATED
    : new AppError(result.code).getStatus();

export const getTransactionId = (result: MoneyOutcome): string | null =>
  result.outcome === OperationOutcome.COMPLETED
    ? result.receipt.transactionId
    : null;

export const presentResult = (
  response: Response,
  result: MoneyResult,
): MoneyReceipt => {
  if (result.isReplay)
    response.setHeader(HttpHeader.IDEMPOTENCY_REPLAYED, "true");
  if (result.outcome === OperationOutcome.REJECTED)
    throw new AppError(result.code);

  return result.receipt;
};

export const describeMoneyRequest = (
  { requestId, actorId, operation }: MoneyRequest,
  details: { attempt: number } | { error: string },
) => ({ requestId, actorId, operation, ...details });
