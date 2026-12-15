"use client";

import { useGetCurrentUserQuery } from "@services/api";
import { useSessionChannel } from "@hooks/use-session-channel";
import { useErrorMessage } from "@hooks/use-error-message";
import { useTranslations } from "next-intl";
import { useAppSelector } from "@hooks/use-app-store";
import { SessionStatus } from "@store/enums/session-status.enum";
import { SignInReason } from "@app/enums/sign-in-reason.enum";
import { useEffect } from "react";
import { useRouter } from "@i18n/navigation";
import { FormAlert } from "@components/form-alert";
import { AppRoute } from "@app/enums/app-route.enum";
import { Spinner } from "@giftcard/ui";
import { Button } from "@components/button";

import type { ChildrenProps } from "@components/types/component.types";

export const SessionGate = ({ children }: ChildrenProps) => {
  const t = useTranslations("session");
  const router = useRouter();
  const readErrorMessage = useErrorMessage();
  const status = useAppSelector(({ session }) => session.status);
  const { data, error, isFetching, refetch } = useGetCurrentUserQuery();
  const isExpired = status === SessionStatus.EXPIRED;
  const isSignedOut = status === SessionStatus.SIGNED_OUT;
  useSessionChannel();

  useEffect(() => {
    if (isSignedOut) router.replace(AppRoute.LOGIN);
    if (isExpired)
      router.replace({
        pathname: AppRoute.LOGIN,
        query: { reason: SignInReason.REQUIRED },
      });
  }, [isExpired, isSignedOut, router]);

  if (!isExpired && !isSignedOut && data) return children;

  if (!isExpired && !isSignedOut && error && !isFetching)
    return (
      <div className="flex flex-col items-start gap-4">
        <FormAlert>{readErrorMessage(error)}</FormAlert>
        <Button onClick={() => void refetch()}>{t("retry")}</Button>
      </div>
    );

  return (
    <div className="flex items-center gap-3">
      <Spinner label={t("checking")} />
      <span aria-hidden="true">{t("checking")}</span>
    </div>
  );
};
