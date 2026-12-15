"use client";

import { announceSession } from "@services/helpers/announce-session";
import { clearAllPendingMoney } from "@services/helpers/pending-money";
import { useLogoutMutation } from "@services/api";
import { useErrorMessage } from "@hooks/use-error-message";
import { useTranslations } from "next-intl";
import { useAppDispatch } from "@hooks/use-app-store";
import { SessionStatus } from "@store/enums/session-status.enum";
import { statusChanged } from "@store/session.slice";
import { Button } from "@components/button";

export const LogoutButton = () => {
  const t = useTranslations("session");
  const dispatch = useAppDispatch();
  const readErrorMessage = useErrorMessage();
  const [logout, { isLoading, error }] = useLogoutMutation();

  const endSession = async () => {
    const result = await logout();
    if (result.error) return;

    clearAllPendingMoney();
    announceSession(SessionStatus.SIGNED_OUT);
    dispatch(statusChanged(SessionStatus.SIGNED_OUT));
  };

  return (
    <>
      {error ? (
        <span role="alert" className="text-sm text-error">
          {readErrorMessage(error)}
        </span>
      ) : null}
      <Button isQuiet isPending={isLoading} onClick={() => void endSession()}>
        {t("logout")}
      </Button>
    </>
  );
};
