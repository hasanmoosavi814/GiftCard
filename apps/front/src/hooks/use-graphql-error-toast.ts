import { useLocale, useTranslations } from "next-intl";
import { summarizeGraphqlError } from "@gql/helpers/summarize-graphql-error";
import { LOCALE_DIRECTION } from "@i18n/utils/locale.constants";
import { TextDirection } from "@i18n/enums/text-direction.enum";
import { ToastPosition } from "@hooks/enums/toast-position.enum";
import { toast } from "sonner";

export const useGraphqlErrorToast = () => {
  const t = useTranslations("errors");
  const locale = useLocale();
  const position =
    LOCALE_DIRECTION[locale] === TextDirection.RTL
      ? ToastPosition.TOP_LEFT
      : ToastPosition.TOP_RIGHT;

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
