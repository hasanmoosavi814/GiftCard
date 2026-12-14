import { useLocale, useTranslations } from "next-intl";
import { LOCALE_DIRECTION } from "@/i18n/routing";
import { FRIENDLY_ERRORS } from "./error-config";
import { toast } from "sonner";

import { type ErrorCode } from "./error-config";

type GraphqlError = {
  graphQLErrors?: Array<{
    extensions?: {
      code?: string;
    };
  }>;
  networkError?: unknown;
};

type GraphqlErrorSummary = {
  code: ErrorCode;
  isUserMistake: boolean;
  isNetworkError: boolean;
};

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
      code: "INTERNAL_SERVER_ERROR",
      isNetworkError: true,
      isUserMistake: false,
    };
  }

  return { code: "UNKNOWN", isNetworkError: false, isUserMistake: false };
};

export const useGraphqlErrorToast = () => {
  const t = useTranslations("errors");
  const locale = useLocale();
  const position =
    LOCALE_DIRECTION[locale] === "rtl" ? "top-left" : "top-right";

  return (error: unknown) => {
    const summary = summarizeGraphqlError(error);
    toast.error(
      summary.isNetworkError ? t("network") : t(`codes.${summary.code}`),
      {
        description: summary.isUserMistake ? undefined : t("contactSupport"),
        position,
      },
    );
  };
};
