import { FIRST_SERVER_ERROR } from "@services/utils/api.constants";
import { UNCERTAIN_STATUSES } from "@services/utils/api.constants";
import { readErrorCode } from "@services/helpers/read-error-code";
import { ErrorCode } from "@giftcard/types";

export const isOutcomeUncertain = (error: unknown): boolean => {
  if (typeof error !== "object" || error === null || !("status" in error))
    return true;
  if (typeof error.status !== "number") return true;
  if (readErrorCode(error) === ErrorCode.CSRF_INVALID) return true;

  return (
    error.status >= FIRST_SERVER_ERROR || UNCERTAIN_STATUSES.has(error.status)
  );
};
