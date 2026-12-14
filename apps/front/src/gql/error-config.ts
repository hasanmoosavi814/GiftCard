// gql/error-config.ts
//
// The error catalogue moved to `@giftcard/config` (messages) and
// `@giftcard/types` (codes and the `FriendlyError` shape) so that the NestJS
// GraphQL error filter and this UI mapping can never drift apart.
// Import sites (`@/gql/error-config`) are unchanged.

export {
  ERROR_MESSAGES,
  FRIENDLY_ERRORS,
  isUserMistake,
} from "@giftcard/config";
export type { ErrorCode, FriendlyError } from "@giftcard/types";
