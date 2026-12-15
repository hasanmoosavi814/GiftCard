"use client";

import { useErrorMessage } from "@hooks/use-error-message";
import { useTranslations } from "next-intl";
import { FormAlert } from "@components/form-alert";
import { isolateLtr } from "@i18n/helpers/isolate-ltr";
import { Button } from "@components/button";

import type { MoneyFeedbackProps } from "@components/types/component.types";

export const MoneyFeedback = ({
  money,
  successMessage,
  pendingMessage,
}: MoneyFeedbackProps) => {
  const t = useTranslations("wallet.feedback");
  const readErrorMessage = useErrorMessage();
  const { receipt, error, isUncertain, isPending } = money;

  return (
    <>
      <div role="status" aria-live="polite">
        {receipt ? (
          <div className="flex flex-col gap-1 rounded-sm border border-darkest-gray px-3 py-2">
            <p className="font-medium">{successMessage}</p>
            {receipt.isReplay ? (
              <p className="text-sm">{t("replayed")}</p>
            ) : null}
            <p className="text-sm wrap-anywhere text-super-dark-gray">
              {t("transactionId", { id: isolateLtr(receipt.transactionId) })}
            </p>
          </div>
        ) : null}
      </div>
      {isUncertain && pendingMessage ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-sm border border-error px-3 py-3"
        >
          <p className="font-medium">{t("uncertainTitle")}</p>
          <p>{pendingMessage}</p>
          {error ? <p className="text-sm">{readErrorMessage(error)}</p> : null}
          <p className="text-sm">{t("uncertainHint")}</p>
          <div className="flex flex-wrap gap-2">
            <Button isPending={isPending} onClick={() => void money.retry()}>
              {t("retry")}
            </Button>
            <Button isQuiet disabled={isPending} onClick={money.discard}>
              {t("discard")}
            </Button>
          </div>
        </div>
      ) : null}
      {error && !isUncertain && !isPending ? (
        <FormAlert>{readErrorMessage(error)}</FormAlert>
      ) : null}
    </>
  );
};
