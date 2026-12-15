import { HttpStatus } from "@nestjs/common";
import { PostgresErrorCode } from "@common/enums/postgres-error-code.enum";
import { PrismaErrorCode } from "@common/enums/prisma-error-code.enum";
import { ErrorCode } from "@common/enums/error-code.enum";

export const STACK_FRAME_PATTERN = /^\s+at /;
export const NON_ERROR_DESCRIPTION = "Non-error value thrown";

export const ERROR_CODE_BY_CLIENT_STATUS: Record<number, ErrorCode> = {
  [HttpStatus.BAD_REQUEST]: ErrorCode.BAD_USER_INPUT,
  [HttpStatus.UNAUTHORIZED]: ErrorCode.UNAUTHENTICATED,
  [HttpStatus.FORBIDDEN]: ErrorCode.FORBIDDEN,
  [HttpStatus.NOT_FOUND]: ErrorCode.NOT_FOUND,
  [HttpStatus.CONFLICT]: ErrorCode.CONFLICT,
  [HttpStatus.PAYLOAD_TOO_LARGE]: ErrorCode.BAD_USER_INPUT,
  [HttpStatus.UNSUPPORTED_MEDIA_TYPE]: ErrorCode.BAD_USER_INPUT,
  [HttpStatus.TOO_MANY_REQUESTS]: ErrorCode.RATE_LIMITED,
};

export const REJECTED_ACCESS_STATUSES: number[] = [
  HttpStatus.UNAUTHORIZED,
  HttpStatus.FORBIDDEN,
  HttpStatus.TOO_MANY_REQUESTS,
];

export const TRANSACTION_CONFLICT_CODES: string[] = [
  PrismaErrorCode.WRITE_CONFLICT,
  PostgresErrorCode.SERIALIZATION_FAILURE,
  PostgresErrorCode.DEADLOCK_DETECTED,
];

export const RETRYABLE_DATABASE_CODES: string[] = [
  ...TRANSACTION_CONFLICT_CODES,
  PrismaErrorCode.DATABASE_UNREACHABLE,
  PrismaErrorCode.CONNECTION_CLOSED,
  PrismaErrorCode.POOL_TIMEOUT,
  PrismaErrorCode.TRANSACTION_TIMEOUT,
  PostgresErrorCode.LOCK_NOT_AVAILABLE,
];
