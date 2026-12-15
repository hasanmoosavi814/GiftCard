import { useLocale, useTranslations } from "next-intl";
import { toDecimalAmount } from "@giftcard/validation";
import { MINOR_DIGITS } from "@hooks/utils/money.constants";
import { isolateLtr } from "@i18n/helpers/isolate-ltr";

export const useDemoAmount = () => {
  const locale = useLocale();
  const t = useTranslations("money");
  const formatter = new Intl.NumberFormat(locale, {
    minimumFractionDigits: MINOR_DIGITS,
    maximumFractionDigits: MINOR_DIGITS,
  });

  return (minorUnits: string) =>
    isolateLtr(
      t("amount", { amount: formatter.format(toDecimalAmount(minorUnits)) }),
    );
};
