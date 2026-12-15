"use client";

import { transferFormSchema, ValidationMessage } from "@giftcard/validation";
import { useMoneyOperation } from "@hooks/use-money-operation";
import { MoneyOperation } from "@services/enums/money-operation.enum";
import { useGetCurrentUserQuery } from "@services/api";
import { PANEL_STYLE } from "@components/utils/style.constants";
import { PANEL_TITLE_STYLE } from "@components/utils/style.constants";
import { MoneyFeedback } from "@components/money-feedback";
import { focusOnMount } from "@components/helpers/focus-on-mount";
import { isolateLtr } from "@i18n/helpers/isolate-ltr";
import { useTranslations } from "next-intl";
import { useDemoAmount } from "@hooks/use-demo-amount";
import { zodResolver } from "@hookform/resolvers/zod";
import { TextField } from "@components/text-field";
import { useForm } from "react-hook-form";
import { useState } from "react";
import { Button } from "@components/button";

import type { TransferFormInput } from "@giftcard/validation";
import type { TransferFormValues } from "@giftcard/validation";
import type { TransferRequest } from "@services/types/money.types";

export const TransferForm = () => {
  const t = useTranslations("wallet.transfer");
  const tValidation = useTranslations("validation");
  const formatAmount = useDemoAmount();
  const { data: user } = useGetCurrentUserQuery();
  const money = useMoneyOperation<TransferRequest>(MoneyOperation.TRANSFER);
  const [review, setReview] = useState<TransferFormValues | null>(null);
  const { register, handleSubmit, formState, reset, setError } = useForm<
    TransferFormInput,
    unknown,
    TransferFormValues
  >({
    resolver: zodResolver(transferFormSchema),
    mode: "onTouched",
    defaultValues: { recipientEmail: "", amount: "" },
  });

  const readFieldError = (name: keyof TransferFormInput) => {
    const message = formState.errors[name]?.message;
    return message ? tValidation(message as ValidationMessage) : undefined;
  };

  const openReview = (values: TransferFormValues) => {
    if (values.recipientEmail === user?.email) {
      setError(
        "recipientEmail",
        { message: ValidationMessage.RECIPIENT_IS_SELF },
        { shouldFocus: true },
      );
      return;
    }
    setReview(values);
  };

  const confirm = async () => {
    if (!review) return;

    const isDone = await money.start({
      recipientEmail: review.recipientEmail,
      amountMinor: review.amount,
    });
    setReview(null);
    if (isDone) reset();
  };

  const describe = (amountMinor: string, recipient: string) => ({
    amount: formatAmount(amountMinor),
    recipient: isolateLtr(recipient),
  });

  return (
    <section aria-labelledby="transfer-title" className={PANEL_STYLE}>
      <h2 id="transfer-title" className={PANEL_TITLE_STYLE}>
        {t("title")}
      </h2>
      <MoneyFeedback
        money={money}
        successMessage={
          money.receipt
            ? t("success", { amount: formatAmount(money.receipt.amountMinor) })
            : ""
        }
        pendingMessage={
          money.pending
            ? t(
                "pendingRequest",
                describe(
                  money.pending.body.amountMinor,
                  money.pending.body.recipientEmail,
                ),
              )
            : null
        }
      />
      {review && !money.isUncertain ? (
        <div
          ref={focusOnMount}
          tabIndex={-1}
          aria-labelledby="transfer-review-title"
          role="group"
          className="flex flex-col gap-4 rounded-sm bg-light-gray p-4 outline-none"
        >
          <p id="transfer-review-title" className="font-medium">
            {t("reviewTitle")}
          </p>
          <dl className="flex flex-col gap-3">
            <div className="flex flex-col">
              <dt className="text-sm text-super-dark-gray">{t("recipient")}</dt>
              <dd className="font-medium wrap-anywhere">
                <bdi>{review.recipientEmail}</bdi>
              </dd>
            </div>
            <div className="flex flex-col">
              <dt className="text-sm text-super-dark-gray">{t("amount")}</dt>
              <dd className="text-xl font-bold tabular-nums">
                {formatAmount(review.amount)}
              </dd>
            </div>
          </dl>
          <div className="flex flex-wrap gap-2">
            <Button isPending={money.isPending} onClick={() => void confirm()}>
              {money.isPending ? t("sending") : t("confirm")}
            </Button>
            <Button
              isQuiet
              disabled={money.isPending}
              onClick={() => setReview(null)}
            >
              {t("edit")}
            </Button>
          </div>
        </div>
      ) : null}
      {review || money.isUncertain ? null : (
        <form
          noValidate
          onSubmit={(event) => void handleSubmit(openReview)(event)}
          className="flex flex-col gap-4"
        >
          <TextField
            id="transfer-recipient"
            label={t("recipient")}
            type="email"
            autoComplete="off"
            required
            error={readFieldError("recipientEmail")}
            {...register("recipientEmail")}
          />
          <TextField
            id="transfer-amount"
            label={t("amount")}
            inputMode="decimal"
            autoComplete="off"
            required
            error={readFieldError("amount")}
            {...register("amount")}
          />
          <Button type="submit">{t("review")}</Button>
        </form>
      )}
    </section>
  );
};
