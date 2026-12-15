import { ERROR_CODE_BY_CLIENT_STATUS } from "@common/utils/error.constants";
import { TRANSACTION_CONFLICT_CODES } from "@common/utils/error.constants";
import { RETRYABLE_DATABASE_CODES } from "@common/utils/error.constants";
import { databaseErrorSchema } from "@common/schemas/driver-error.schema";
import { NON_ERROR_DESCRIPTION } from "@common/utils/error.constants";
import { STACK_FRAME_PATTERN } from "@common/utils/error.constants";
import { PrismaErrorCode } from "@common/enums/prisma-error-code.enum";
import { HttpStatus } from "@nestjs/common";
import { ErrorCode } from "@common/enums/error-code.enum";
import { AppError } from "@common/errors/app.error";
import { Prisma } from "@generated/prisma/client";

import type { ClassifiedError } from "@common/types/error.types";

export const classifyError = (exception: unknown): ClassifiedError => {
  if (exception instanceof AppError)
    return { status: exception.getStatus(), code: exception.code };

  if (
    exception instanceof Error &&
    "status" in exception &&
    typeof exception.status === "number" &&
    exception.status in ERROR_CODE_BY_CLIENT_STATUS
  )
    return {
      status: exception.status,
      code: ERROR_CODE_BY_CLIENT_STATUS[exception.status],
    };

  return {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    code: ErrorCode.INTERNAL_SERVER_ERROR,
  };
};

const findRootError = (exception: unknown): unknown =>
  exception instanceof AppError && exception.cause
    ? exception.cause
    : exception;

export const describeErrorSafely = (exception: unknown): string => {
  const error = findRootError(exception);
  if (!(error instanceof Error)) return NON_ERROR_DESCRIPTION;

  const driverCode = "code" in error ? ` ${String(error.code)}` : "";
  const frames = (error.stack ?? "")
    .split("\n")
    .filter((line) => STACK_FRAME_PATTERN.test(line));
  return [`${error.name}${driverCode}`, ...frames].join("\n");
};

export const isUniqueViolation = (exception: unknown): boolean =>
  exception instanceof Prisma.PrismaClientKnownRequestError &&
  exception.code === String(PrismaErrorCode.UNIQUE_VIOLATION);

const readDatabaseCodes = (exception: unknown): string[] => [
  exception instanceof Prisma.PrismaClientKnownRequestError
    ? exception.code
    : "",
  databaseErrorSchema.safeParse(exception).data ?? "",
];

export const isTransactionConflict = (exception: unknown): boolean =>
  readDatabaseCodes(exception).some((code) =>
    TRANSACTION_CONFLICT_CODES.includes(code),
  );

export const isRetryableDatabaseError = (exception: unknown): boolean =>
  readDatabaseCodes(exception).some((code) =>
    RETRYABLE_DATABASE_CODES.includes(code),
  );
