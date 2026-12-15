"use client";

import { loginSchema, registerSchema } from "@giftcard/validation";
import { useErrorMessage } from "@hooks/use-error-message";
import { useTranslations } from "next-intl";
import { useAuthSubmit } from "@hooks/use-auth-submit";
import { zodResolver } from "@hookform/resolvers/zod";
import { TextField } from "@components/text-field";
import { FormAlert } from "@components/form-alert";
import { AuthMode } from "@components/enums/auth-mode.enum";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@components/button";

import type { LoginValues, ValidationMessage } from "@giftcard/validation";
import type { AuthFormProps } from "@components/types/component.types";

export const AuthForm = ({ mode }: AuthFormProps) => {
  const t = useTranslations("auth");
  const tValidation = useTranslations("validation");
  const readErrorMessage = useErrorMessage();
  const { submit, isPending, error } = useAuthSubmit(mode);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const isRegistration = mode === AuthMode.REGISTER;

  const { register, handleSubmit, formState } = useForm<LoginValues>({
    resolver: zodResolver(isRegistration ? registerSchema : loginSchema),
    mode: "onTouched",
    defaultValues: { email: "", password: "" },
  });

  const readFieldError = (name: keyof LoginValues) => {
    const message = formState.errors[name]?.message;
    return message ? tValidation(message as ValidationMessage) : undefined;
  };

  return (
    <form
      noValidate
      method="post"
      onSubmit={(event) => void handleSubmit(submit)(event)}
      className="flex flex-col gap-5"
    >
      {error ? <FormAlert>{readErrorMessage(error)}</FormAlert> : null}
      <TextField
        label={t("email")}
        type="email"
        autoComplete="email"
        required
        error={readFieldError("email")}
        {...register("email")}
      />
      <TextField
        label={t("password")}
        type={isPasswordVisible ? "text" : "password"}
        autoComplete={isRegistration ? "new-password" : "current-password"}
        required
        hint={isRegistration ? t("passwordHint") : undefined}
        error={readFieldError("password")}
        action={
          <Button
            isQuiet
            aria-pressed={isPasswordVisible}
            aria-label={t("showPassword")}
            onClick={() => setIsPasswordVisible(!isPasswordVisible)}
          >
            {isPasswordVisible ? t("hide") : t("show")}
          </Button>
        }
        {...register("password")}
      />
      <Button type="submit" isPending={isPending}>
        {isPending ? t(`${mode}.pending`) : t(`${mode}.submit`)}
      </Button>
    </form>
  );
};
