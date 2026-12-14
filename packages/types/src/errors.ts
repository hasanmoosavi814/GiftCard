/**
 * Stable error codes the API returns in the `code` field.
 *
 * The frontend maps these onto user-facing copy
 * (`@giftcard/config` -> `FRIENDLY_ERRORS`), so both sides must agree.
 */
export enum ErrorCode {
  UNAUTHENTICATED = "UNAUTHENTICATED",
  INVALID_CREDENTIALS = "INVALID_CREDENTIALS",
  INVALID_SESSION = "INVALID_SESSION",
  INVALID_TOKEN = "INVALID_TOKEN",
  FORBIDDEN = "FORBIDDEN",
  CSRF_INVALID = "CSRF_INVALID",
  INSUFFICIENT_ROLE = "INSUFFICIENT_ROLE",
  INVALID_ROLE = "INVALID_ROLE",
  NOT_FOUND = "NOT_FOUND",
  USER_NOT_FOUND = "USER_NOT_FOUND",
  RECORD_NOT_FOUND = "RECORD_NOT_FOUND",
  CONFLICT = "CONFLICT",
  DUPLICATE_ENTRY = "DUPLICATE_ENTRY",
  EMAIL_ALREADY_EXISTS = "EMAIL_ALREADY_EXISTS",
  EMAIL_UNAVAILABLE = "EMAIL_UNAVAILABLE",
  USERNAME_TAKEN = "USERNAME_TAKEN",
  BAD_USER_INPUT = "BAD_USER_INPUT",
  VALIDATION_ERROR = "VALIDATION_ERROR",
  REQUIRED_FIELD = "REQUIRED_FIELD",
  INVALID_FORMAT = "INVALID_FORMAT",
  TOO_MANY_REQUESTS = "TOO_MANY_REQUESTS",
  RATE_LIMITED = "RATE_LIMITED",
  RATE_LIMIT_EXCEEDED = "RATE_LIMIT_EXCEEDED",
  INTERNAL_SERVER_ERROR = "INTERNAL_SERVER_ERROR",
  DATABASE_ERROR = "DATABASE_ERROR",
  UNKNOWN = "UNKNOWN",
}

export function isErrorCode(value: unknown): value is ErrorCode {
  return (
    typeof value === "string" &&
    (Object.values(ErrorCode) as string[]).includes(value)
  );
}

/** Error shape consumed by the UI after normalization. */
export interface FriendlyError {
  code: ErrorCode;
  message: string;
  isUserMistake: boolean;
  httpStatus?: number;
}
