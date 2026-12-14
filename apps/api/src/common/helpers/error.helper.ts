import { ERROR_CODE_BY_CLIENT_STATUS } from "@common/utils/error.constants";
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

export const describeErrorSafely = (exception: unknown): string => {
  if (!(exception instanceof Error)) return NON_ERROR_DESCRIPTION;

  const driverCode = "code" in exception ? ` ${String(exception.code)}` : "";
  const frames = (exception.stack ?? "")
    .split("\n")
    .filter((line) => STACK_FRAME_PATTERN.test(line));
  return [`${exception.name}${driverCode}`, ...frames].join("\n");
};

export const isUniqueViolation = (exception: unknown): boolean =>
  exception instanceof Prisma.PrismaClientKnownRequestError &&
  exception.code === String(PrismaErrorCode.UNIQUE_VIOLATION);
