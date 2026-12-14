import { ErrorCode } from "@common/enums/error-code.enum";
import { AppError } from "@common/errors/app.error";

import type { ValidationError } from "class-validator";
import type { ConstraintContext } from "@common/types/error.types";

const readConstraintCode = ({ contexts }: ValidationError): ErrorCode =>
  Object.values((contexts ?? {}) as Record<string, ConstraintContext>)[0]
    ?.errorCode ?? ErrorCode.VALIDATION_ERROR;

export const createValidationError = (errors: ValidationError[]): AppError => {
  const codes = new Set(errors.map(readConstraintCode));
  const [code] = codes;

  return new AppError(
    codes.size === 1 && code ? code : ErrorCode.VALIDATION_ERROR,
  );
};
