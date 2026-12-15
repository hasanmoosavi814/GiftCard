import { ErrorCode } from "@giftcard/types";

import type { FriendlyError } from "@giftcard/types";

/**
 * User-facing copy for every API error code.
 *
 * Lives in a shared package so the API can assert that every code it emits
 * has a message, and the frontend can render it without a round trip.
 */
export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  // Auth / Session
  UNAUTHENTICATED: "Please sign in to continue.",
  INVALID_CREDENTIALS: "Email or password is incorrect.",
  INVALID_SESSION: "Your session has expired. Please sign in again.",
  INVALID_TOKEN: "Invalid or expired authentication token.",

  // Authorization
  FORBIDDEN: "You do not have permission to perform this action.",
  CSRF_INVALID:
    "Your request could not be verified. Please refresh and try again.",
  DEMO_DISABLED: "Demo top-ups are turned off.",
  INSUFFICIENT_ROLE: "Your role does not allow this operation.",
  INVALID_ROLE: "Invalid role specified.",

  // Not Found
  NOT_FOUND: "The requested resource was not found.",
  USER_NOT_FOUND: "User not found.",
  RECORD_NOT_FOUND: "Record not found.",
  RECIPIENT_UNAVAILABLE: "This recipient cannot receive funds.",

  // Conflict / Duplicate
  CONFLICT: "This action conflicts with existing data.",
  IDEMPOTENCY_CONFLICT:
    "This request key was already used with different details.",
  LIMIT_EXCEEDED: "This amount exceeds the allowed limit.",
  INSUFFICIENT_FUNDS: "Your balance is too low for this amount.",
  BALANCE_LIMIT: "The recipient's wallet cannot hold this amount.",
  DUPLICATE_ENTRY: "This item already exists.",
  EMAIL_ALREADY_EXISTS: "This email is already in use.",
  EMAIL_UNAVAILABLE: "This email cannot be used.",
  USERNAME_TAKEN: "This username is already taken.",

  // Validation
  BAD_USER_INPUT: "Please check your input data.",
  VALIDATION_ERROR: "One or more fields are invalid.",
  REQUIRED_FIELD: "This field is required.",
  INVALID_FORMAT: "Invalid format.",
  INVALID_AMOUNT: "Enter a valid amount.",
  INVALID_FILTER: "One or more filters are invalid.",
  SELF_TRANSFER: "You cannot send funds to yourself.",
  IDEMPOTENCY_KEY_REQUIRED: "A valid Idempotency-Key header is required.",

  // Rate Limit
  TOO_MANY_REQUESTS: "Too many requests. Please try again later.",
  RATE_LIMITED: "Too many requests. Please try again later.",
  RATE_LIMIT_EXCEEDED: "Rate limit exceeded.",

  // Server
  INTERNAL_SERVER_ERROR: "Something went wrong. Please try again later.",
  DATABASE_ERROR: "A database error occurred.",
  RETRY_LATER: "The service is busy. Please try again.",

  // Fallback
  UNKNOWN: "An unexpected error occurred.",
};

const HTTP_STATUS: Record<ErrorCode, number> = {
  UNAUTHENTICATED: 401,
  INVALID_CREDENTIALS: 401,
  INVALID_SESSION: 401,
  INVALID_TOKEN: 401,
  FORBIDDEN: 403,
  CSRF_INVALID: 403,
  DEMO_DISABLED: 403,
  INSUFFICIENT_ROLE: 403,
  INVALID_ROLE: 400,
  NOT_FOUND: 404,
  USER_NOT_FOUND: 404,
  RECORD_NOT_FOUND: 404,
  RECIPIENT_UNAVAILABLE: 404,
  CONFLICT: 409,
  IDEMPOTENCY_CONFLICT: 409,
  LIMIT_EXCEEDED: 409,
  INSUFFICIENT_FUNDS: 409,
  BALANCE_LIMIT: 409,
  DUPLICATE_ENTRY: 409,
  EMAIL_ALREADY_EXISTS: 409,
  EMAIL_UNAVAILABLE: 409,
  USERNAME_TAKEN: 409,
  BAD_USER_INPUT: 400,
  VALIDATION_ERROR: 400,
  REQUIRED_FIELD: 400,
  INVALID_FORMAT: 400,
  INVALID_AMOUNT: 400,
  INVALID_FILTER: 400,
  SELF_TRANSFER: 400,
  IDEMPOTENCY_KEY_REQUIRED: 400,
  TOO_MANY_REQUESTS: 429,
  RATE_LIMITED: 429,
  RATE_LIMIT_EXCEEDED: 429,
  INTERNAL_SERVER_ERROR: 500,
  DATABASE_ERROR: 500,
  RETRY_LATER: 503,
  UNKNOWN: 500,
};

/**
 * Codes that describe something the *caller* did wrong. Anything else is a
 * server fault and must never leak its underlying detail to the client.
 */
const USER_MISTAKE_CODES = new Set<ErrorCode>([
  ErrorCode.UNAUTHENTICATED,
  ErrorCode.INVALID_CREDENTIALS,
  ErrorCode.INVALID_SESSION,
  ErrorCode.INVALID_TOKEN,
  ErrorCode.FORBIDDEN,
  ErrorCode.CSRF_INVALID,
  ErrorCode.DEMO_DISABLED,
  ErrorCode.INSUFFICIENT_ROLE,
  ErrorCode.INVALID_ROLE,
  ErrorCode.NOT_FOUND,
  ErrorCode.USER_NOT_FOUND,
  ErrorCode.RECORD_NOT_FOUND,
  ErrorCode.RECIPIENT_UNAVAILABLE,
  ErrorCode.CONFLICT,
  ErrorCode.IDEMPOTENCY_CONFLICT,
  ErrorCode.LIMIT_EXCEEDED,
  ErrorCode.INSUFFICIENT_FUNDS,
  ErrorCode.BALANCE_LIMIT,
  ErrorCode.DUPLICATE_ENTRY,
  ErrorCode.EMAIL_ALREADY_EXISTS,
  ErrorCode.EMAIL_UNAVAILABLE,
  ErrorCode.USERNAME_TAKEN,
  ErrorCode.BAD_USER_INPUT,
  ErrorCode.VALIDATION_ERROR,
  ErrorCode.REQUIRED_FIELD,
  ErrorCode.INVALID_FORMAT,
  ErrorCode.INVALID_AMOUNT,
  ErrorCode.INVALID_FILTER,
  ErrorCode.SELF_TRANSFER,
  ErrorCode.IDEMPOTENCY_KEY_REQUIRED,
  ErrorCode.TOO_MANY_REQUESTS,
  ErrorCode.RATE_LIMITED,
  ErrorCode.RATE_LIMIT_EXCEEDED,
]);

export function isUserMistake(code: ErrorCode): boolean {
  return USER_MISTAKE_CODES.has(code);
}

function buildFriendlyErrors(): Record<ErrorCode, FriendlyError> {
  const entries = (Object.keys(ERROR_MESSAGES) as ErrorCode[]).map((code) => [
    code,
    {
      code,
      message: ERROR_MESSAGES[code],
      isUserMistake: isUserMistake(code),
      httpStatus: HTTP_STATUS[code],
    } satisfies FriendlyError,
  ]);

  return Object.fromEntries(entries) as Record<ErrorCode, FriendlyError>;
}

/** Canonical, fully derived error catalogue. */
export const FRIENDLY_ERRORS: Record<ErrorCode, FriendlyError> =
  buildFriendlyErrors();
