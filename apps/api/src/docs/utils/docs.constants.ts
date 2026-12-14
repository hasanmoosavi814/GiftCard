import { EndpointAccess } from "@docs/enums/endpoint-access.enum";
import { SecurityScheme } from "@docs/enums/security-scheme.enum";
import { ErrorCode } from "@common/enums/error-code.enum";

export const DOCS_TITLE = "GiftCard demo wallet API";
export const DOCS_VERSION = "1.0";
export const DOCS_DESCRIPTION = [
  "Demo wallet with fictional DEMO money. No real payment takes place.",
  '**Amounts** are strings of minor units: `"10000"` is 100.00 DEMO.',
  "**Try it here:** 1. Run `GET /api/v1/auth/csrf` and copy `csrfToken`. 2. Select **Authorize** and paste it under `csrfToken`. 3. Register or log in. The browser stores and sends the HttpOnly session cookies by itself, so leave the two cookie fields empty.",
  "Running `/auth/csrf` again replaces the token, so authorize again afterwards.",
  "**Other HTTP clients** must keep cookies and, for POST requests, send an allowed `Origin` header and the token as `X-CSRF-Token`.",
  "**Retries:** money requests need an `Idempotency-Key`. After a timeout or 503, repeat the same key and body. Use a new key only for a new intention.",
  "**Errors** always have the shape of `ErrorResponseDto`. A JSON body over 16 KB is answered with status 413.",
].join("\n\n");

export const EXAMPLE_ID = "0d6f0f5e-3c43-4b0e-8d4f-6f1f5f0f7a10";
export const EXAMPLE_EMAIL = "a@example.test";
export const EXAMPLE_AMOUNT = "10000";
export const EXAMPLE_TIME = "2026-12-14T10:00:00.000Z";

export const ACCESS_SECURITY: Record<EndpointAccess, SecurityScheme[]> = {
  [EndpointAccess.PUBLIC]: [],
  [EndpointAccess.REFRESH]: [SecurityScheme.REFRESH],
  [EndpointAccess.SIGNED_IN]: [SecurityScheme.ACCESS],
  [EndpointAccess.USER]: [SecurityScheme.ACCESS],
  [EndpointAccess.ADMIN]: [SecurityScheme.ACCESS],
};

export const ACCESS_ERRORS: Record<EndpointAccess, ErrorCode[]> = {
  [EndpointAccess.PUBLIC]: [],
  [EndpointAccess.REFRESH]: [ErrorCode.UNAUTHENTICATED],
  [EndpointAccess.SIGNED_IN]: [ErrorCode.UNAUTHENTICATED],
  [EndpointAccess.USER]: [ErrorCode.UNAUTHENTICATED, ErrorCode.FORBIDDEN],
  [EndpointAccess.ADMIN]: [ErrorCode.UNAUTHENTICATED, ErrorCode.FORBIDDEN],
};

export const MUTATION_ERRORS = [ErrorCode.FORBIDDEN, ErrorCode.CSRF_INVALID];
export const BODY_ERRORS = [
  ErrorCode.VALIDATION_ERROR,
  ErrorCode.BAD_USER_INPUT,
];
export const LIST_ERRORS = [
  ErrorCode.INVALID_FILTER,
  ErrorCode.VALIDATION_ERROR,
];
export const MONEY_ERRORS = [
  ...BODY_ERRORS,
  ErrorCode.INVALID_AMOUNT,
  ErrorCode.IDEMPOTENCY_KEY_REQUIRED,
  ErrorCode.IDEMPOTENCY_CONFLICT,
  ErrorCode.RETRY_LATER,
];
export const COMMON_ERRORS = [
  ErrorCode.RATE_LIMITED,
  ErrorCode.INTERNAL_SERVER_ERROR,
];
