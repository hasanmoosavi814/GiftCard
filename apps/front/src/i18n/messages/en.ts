import type { ErrorCode } from "@gql/error-config";

const en = {
  metadata: {
    title: "GiftCard",
    description: "Digital wallet technical assessment.",
  },
  home: {
    title: "Welcome to GiftCard",
    description: "The digital wallet application is being prepared.",
  },
  localeSwitcher: {
    label: "Language",
  },
  errors: {
    network: "Unable to connect to the server.",
    contactSupport: "Please try again or contact support.",
    codes: {
      UNAUTHENTICATED: "Please sign in to continue.",
      INVALID_CREDENTIALS: "Email or password is incorrect.",
      INVALID_SESSION: "Your session has expired. Please sign in again.",
      INVALID_TOKEN: "Invalid or expired authentication token.",
      FORBIDDEN: "You do not have permission to perform this action.",
      CSRF_INVALID:
        "Your request could not be verified. Please refresh and try again.",
      DEMO_DISABLED: "Demo top-ups are turned off.",
      INSUFFICIENT_ROLE: "Your role does not allow this operation.",
      INVALID_ROLE: "Invalid role specified.",
      NOT_FOUND: "The requested resource was not found.",
      USER_NOT_FOUND: "User not found.",
      RECORD_NOT_FOUND: "Record not found.",
      RECIPIENT_UNAVAILABLE: "This recipient cannot receive funds.",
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
      BAD_USER_INPUT: "Please check your input data.",
      VALIDATION_ERROR: "One or more fields are invalid.",
      REQUIRED_FIELD: "This field is required.",
      INVALID_FORMAT: "Invalid format.",
      INVALID_AMOUNT: "Enter a valid amount.",
      INVALID_FILTER: "One or more filters are invalid.",
      SELF_TRANSFER: "You cannot send funds to yourself.",
      IDEMPOTENCY_KEY_REQUIRED: "A valid Idempotency-Key header is required.",
      TOO_MANY_REQUESTS: "Too many requests. Please try again later.",
      RATE_LIMITED: "Too many requests. Please try again later.",
      RATE_LIMIT_EXCEEDED: "Rate limit exceeded.",
      INTERNAL_SERVER_ERROR: "Something went wrong. Please try again later.",
      DATABASE_ERROR: "A database error occurred.",
      RETRY_LATER: "The service is busy. Please try again.",
      UNKNOWN: "An unexpected error occurred.",
    } satisfies Record<ErrorCode, string>,
  },
};

export default en;
