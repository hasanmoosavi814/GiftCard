import { useLoginMutation, useRegisterMutation } from "@services/api";
import { announceSession } from "@services/helpers/announce-session";
import { useAppDispatch } from "@hooks/use-app-store";
import { useRef, useState } from "react";
import { SessionStatus } from "@store/enums/session-status.enum";
import { useRouter } from "@i18n/navigation";
import { AppRoute } from "@app/enums/app-route.enum";
import { AuthMode } from "@components/enums/auth-mode.enum";
import { api } from "@services/api";

import type { LoginValues } from "@giftcard/validation";

export const useAuthSubmit = (mode: AuthMode) => {
  const [register] = useRegisterMutation();
  const [login] = useLoginMutation();
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const isSubmitting = useRef(false);
  const dispatch = useAppDispatch();
  const router = useRouter();

  const submit = async (values: LoginValues) => {
    if (isSubmitting.current) return;

    isSubmitting.current = true;
    setIsPending(true);
    setError(null);
    try {
      await (mode === AuthMode.LOGIN ? login : register)(values).unwrap();
      dispatch(api.util.resetApiState());
      announceSession(SessionStatus.SIGNED_IN);
      router.replace(AppRoute.WALLET);
    } catch (failure) {
      setError(failure);
      setIsPending(false);
      isSubmitting.current = false;
    }
  };

  return { submit, isPending, error };
};
