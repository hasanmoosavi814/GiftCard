import { ErrorCode, isErrorCode } from "@giftcard/types";

export const readErrorCode = (error: unknown): ErrorCode | null => {
  if (typeof error !== "object" || error === null) return null;
  if (!("data" in error) || typeof error.data !== "object" || !error.data)
    return null;

  const code = "code" in error.data ? error.data.code : undefined;
  return isErrorCode(code) ? code : ErrorCode.UNKNOWN;
};
