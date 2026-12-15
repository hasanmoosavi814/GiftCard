"use client";

import { useMoneyOperation } from "@hooks/use-money-operation";
import { MoneyOperation } from "@services/enums/money-operation.enum";
import { PANEL_STYLE } from "@components/utils/style.constants";
import { PANEL_TITLE_STYLE } from "@components/utils/style.constants";
import { MoneyFeedback } from "@components/money-feedback";
import { TOP_UP_LIMIT_MINOR_UNITS } from "@components/utils/wallet.constants";
import { DAILY_TOP_UP_LIMIT_MINOR_UNITS } from "@components/utils/wallet.constants";
import { useTranslations } from "next-intl";
import { topUpFormSchema } from "@giftcard/validation";
import { useDemoAmount } from "@hooks/use-demo-amount";
import { zodResolver } from "@hookform/resolvers/zod";
import { TextField } from "@components/text-field";
import { useForm } from "react-hook-form";
import { Button } from "@components/button";

import type { TopUpFormInput, TopUpFormValues } from "@giftcard/validation";
import type { TopUpRequest } from "@services/types/money.types";
import type { ValidationMessage } from "@giftcard/validation";

export const TopUpForm = () => {
  const t = useTranslations("wallet.topUp");
  const tValidation = useTranslations("validation");
  const formatAmount = useDemoAmount();
  const money = useMoneyOperation<TopUpRequest>(MoneyOperation.TOP_UP);
  const { register, handleSubmit, formState, reset } = useForm<
    TopUpFormInput,
    unknown,
    TopUpFormValues
  >({
    resolver: zodResolver(topUpFormSchema),
    mode: "onTouched",
    defaultValues: { amount: "" },
  });
  const amountError = formState.errors.amount?.message;

  const submit = async ({ amount }: TopUpFormValues) => {
    if (await money.start({ amountMinor: amount })) reset();
  };

  return (
    <section aria-labelledby="top-up-title" className={PANEL_STYLE}>
      <h2 id="top-up-title" className={PANEL_TITLE_STYLE}>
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
            ? t("pendingRequest", {
                amount: formatAmount(money.pending.body.amountMinor),
              })
            : null
        }
      />
      {money.isUncertain ? null : (
        <form
          noValidate
          onSubmit={(event) => void handleSubmit(submit)(event)}
          className="flex flex-col gap-4"
        >
          <TextField
            id="top-up-amount"
            label={t("amount")}
            inputMode="decimal"
            autoComplete="off"
            required
            hint={t("hint", {
              perRequest: formatAmount(TOP_UP_LIMIT_MINOR_UNITS),
              perDay: formatAmount(DAILY_TOP_UP_LIMIT_MINOR_UNITS),
            })}
            error={
              amountError
                ? tValidation(amountError as ValidationMessage)
                : undefined
            }
            {...register("amount")}
          />
          <Button type="submit" isPending={money.isPending}>
            {money.isPending ? t("sending") : t("submit")}
          </Button>
        </form>
      )}
    </section>
  );
};
