import { readErrorCode } from "@services/helpers/read-error-code";
import { useTranslations } from "next-intl";

export const useErrorMessage = () => {
  const t = useTranslations("errors");

  return (error: unknown): string => {
    const code = readErrorCode(error);
    return code ? t(`codes.${code}`) : t("network");
  };
};
