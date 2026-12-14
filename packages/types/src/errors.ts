/**
 * GraphQL error codes emitted by the API in `extensions.code`.
 *
 * The frontend maps these onto user-facing copy
 * (`@giftcard/config` -> `FRIENDLY_ERRORS`), so both sides must agree.
 */
export const ERROR_CODES = [
  // Auth / Session
  "UNAUTHENTICATED",
  "INVALID_SESSION",
  "INVALID_TOKEN",
  // Authorization
  "FORBIDDEN",
  "INSUFFICIENT_ROLE",
  "INVALID_ROLE",
  // Not found
  "NOT_FOUND",
  "USER_NOT_FOUND",
  "RECORD_NOT_FOUND",
  // Conflict
  "CONFLICT",
  "DUPLICATE_ENTRY",
  "EMAIL_ALREADY_EXISTS",
  "USERNAME_TAKEN",
  // Validation
  "BAD_USER_INPUT",
  "VALIDATION_ERROR",
  "REQUIRED_FIELD",
  "INVALID_FORMAT",
  // Rate limiting
  "TOO_MANY_REQUESTS",
  "RATE_LIMIT_EXCEEDED",
  // Server
  "INTERNAL_SERVER_ERROR",
  "DATABASE_ERROR",
  // Fallback
  "UNKNOWN",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export function isErrorCode(value: unknown): value is ErrorCode {
  return (
    typeof value === "string" &&
    (ERROR_CODES as readonly string[]).includes(value)
  );
}

/** Error shape consumed by the UI after normalization. */
export interface FriendlyError {
  code: ErrorCode;
  message: string;
  isUserMistake: boolean;
  httpStatus?: number;
}
