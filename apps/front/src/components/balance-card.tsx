"use client";

import { useErrorMessage } from "@hooks/use-error-message";
import { useGetWalletQuery } from "@services/api";
import { useTranslations } from "next-intl";
import { useDemoAmount } from "@hooks/use-demo-amount";
import { Spinner } from "@giftcard/ui";
import { Button } from "@components/button";

export const BalanceCard = () => {
  const t = useTranslations("wallet.balance");
  const formatAmount = useDemoAmount();
  const readErrorMessage = useErrorMessage();
  const { data, error, isLoading, isFetching, refetch } = useGetWalletQuery();

  return (
    <section
      aria-labelledby="balance-title"
      aria-busy={isFetching}
      className="rounded-theme flex flex-col gap-3 bg-primary p-6 text-primary-foreground md:p-8"
    >
      <h2 id="balance-title" className="text-base font-medium">
        {t("title")}
      </h2>
      {data ? (
        <p className="text-4xl font-bold wrap-anywhere tabular-nums md:text-5xl">
          {formatAmount(data.balanceMinor)}
        </p>
      ) : null}
      {isLoading ? <Spinner label={t("loading")} /> : null}
      {!data && error && !isFetching ? (
        <div className="flex flex-col items-start gap-3">
          <p role="alert">{readErrorMessage(error)}</p>
          <Button
            isQuiet
            className="border-primary-foreground text-primary-foreground hover:bg-mid-primary"
            onClick={() => void refetch()}
          >
            {t("retry")}
          </Button>
        </div>
      ) : null}
      <p className="text-sm">{t("demoNote")}</p>
    </section>
  );
};
