import type { ErrorCode } from "@gql/error-config";

export type GraphqlError = {
  graphQLErrors?: Array<{
    extensions?: {
      code?: string;
    };
  }>;
  networkError?: unknown;
};

export type GraphqlErrorSummary = {
  code: ErrorCode;
  isUserMistake: boolean;
  isNetworkError: boolean;
};
