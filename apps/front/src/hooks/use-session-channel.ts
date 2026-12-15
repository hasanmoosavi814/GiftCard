"use client";

import { SESSION_CHANNEL } from "@services/utils/api.constants";
import { clearAllPendingMoney } from "@services/helpers/pending-money";
import { useAppDispatch } from "@hooks/use-app-store";
import { SessionStatus } from "@store/enums/session-status.enum";
import { statusChanged } from "@store/session.slice";
import { useEffect } from "react";
import { api } from "@services/api";

export const useSessionChannel = () => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const channel = new BroadcastChannel(SESSION_CHANNEL);
    channel.onmessage = ({ data }: MessageEvent<SessionStatus>) => {
      if (data === SessionStatus.SIGNED_OUT) {
        clearAllPendingMoney();
        dispatch(statusChanged(data));
      } else dispatch(api.util.resetApiState());
    };
    return () => channel.close();
  }, [dispatch]);
};
