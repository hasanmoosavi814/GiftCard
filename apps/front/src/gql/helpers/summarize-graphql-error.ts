import { ErrorCode, FRIENDLY_ERRORS } from "@gql/error-config";

import type { GraphqlError } from "@gql/types/graphql-error.types";
import type { GraphqlErrorSummary } from "@gql/types/graphql-error.types";

export const summarizeGraphqlError = (error: unknown): GraphqlErrorSummary => {
  const gqlError = error as GraphqlError;
  const code = gqlError.graphQLErrors?.[0]?.extensions?.code;

  if (typeof code === "string" && code in FRIENDLY_ERRORS) {
    const known = FRIENDLY_ERRORS[code as ErrorCode];
    return {
      code: known.code,
      isNetworkError: false,
      isUserMistake: known.isUserMistake,
    };
  }

  if (gqlError.networkError) {
    return {
      code: ErrorCode.INTERNAL_SERVER_ERROR,
      isNetworkError: true,
      isUserMistake: false,
    };
  }

  return {
    code: ErrorCode.UNKNOWN,
    isNetworkError: false,
    isUserMistake: false,
  };
};
