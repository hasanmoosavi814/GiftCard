import type { ErrorCode } from "@common/enums/error-code.enum";

export type ClassifiedError = {
  status: number;
  code: ErrorCode;
};
