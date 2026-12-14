import type { ErrorCode, FriendlyError } from "@giftcard/types";

/**
 * User-facing copy for every GraphQL error code.
 *
 * Lives in a shared package so the API can assert that every code it emits
 * has a message, and the frontend can render it without a round trip.
 */
export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  // Auth / Session
  UNAUTHENTICATED: "Please sign in to continue.",
  INVALID_SESSION: "Your session has expired. Please sign in again.",
  INVALID_TOKEN: "Invalid or expired authentication token.",

  // Authorization
  FORBIDDEN: "You do not have permission to perform this action.",
  INSUFFICIENT_ROLE: "Your role does not allow this operation.",
  INVALID_ROLE: "Invalid role specified.",

  // Not Found
  NOT_FOUND: "The requested resource was not found.",
  USER_NOT_FOUND: "User not found.",
  RECORD_NOT_FOUND: "Record not found.",

  // Conflict / Duplicate
  CONFLICT: "This action conflicts with existing data.",
  DUPLICATE_ENTRY: "This item already exists.",
  EMAIL_ALREADY_EXISTS: "This email is already in use.",
  USERNAME_TAKEN: "This username is already taken.",

  // Validation
  BAD_USER_INPUT: "Please check your input data.",
  VALIDATION_ERROR: "One or more fields are invalid.",
  REQUIRED_FIELD: "This field is required.",
  INVALID_FORMAT: "Invalid format.",

  // Rate Limit
  TOO_MANY_REQUESTS: "Too many requests. Please try again later.",
  RATE_LIMIT_EXCEEDED: "Rate limit exceeded.",

  // Server
  INTERNAL_SERVER_ERROR: "Something went wrong. Please try again later.",
  DATABASE_ERROR: "A database error occurred.",

  // Fallback
  UNKNOWN: "An unexpected error occurred.",
};

const HTTP_STATUS: Record<ErrorCode, number> = {
  UNAUTHENTICATED: 401,
  INVALID_SESSION: 401,
  INVALID_TOKEN: 401,
  FORBIDDEN: 403,
  INSUFFICIENT_ROLE: 403,
  INVALID_ROLE: 400,
  NOT_FOUND: 404,
  USER_NOT_FOUND: 404,
  RECORD_NOT_FOUND: 404,
  CONFLICT: 409,
  DUPLICATE_ENTRY: 409,
  EMAIL_ALREADY_EXISTS: 409,
  USERNAME_TAKEN: 409,
  BAD_USER_INPUT: 400,
  VALIDATION_ERROR: 400,
  REQUIRED_FIELD: 400,
  INVALID_FORMAT: 400,
  TOO_MANY_REQUESTS: 429,
  RATE_LIMIT_EXCEEDED: 429,
  INTERNAL_SERVER_ERROR: 500,
  DATABASE_ERROR: 500,
  UNKNOWN: 500,
};

/**
 * Codes that describe something the *caller* did wrong. Anything else is a
 * server fault and must never leak its underlying detail to the client.
 */
const USER_MISTAKE_CODES = new Set<ErrorCode>([
  "UNAUTHENTICATED",
  "INVALID_SESSION",
  "INVALID_TOKEN",
  "FORBIDDEN",
  "INSUFFICIENT_ROLE",
  "INVALID_ROLE",
  "NOT_FOUND",
  "USER_NOT_FOUND",
  "RECORD_NOT_FOUND",
  "CONFLICT",
  "DUPLICATE_ENTRY",
  "EMAIL_ALREADY_EXISTS",
  "USERNAME_TAKEN",
  "BAD_USER_INPUT",
  "VALIDATION_ERROR",
  "REQUIRED_FIELD",
  "INVALID_FORMAT",
  "TOO_MANY_REQUESTS",
  "RATE_LIMIT_EXCEEDED",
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
