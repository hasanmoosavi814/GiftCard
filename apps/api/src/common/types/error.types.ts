import type { ErrorCode } from "@common/enums/error-code.enum";

export type ConstraintContext = { errorCode?: ErrorCode };

export type ClassifiedError = {
  status: number;
  code: ErrorCode;
};
