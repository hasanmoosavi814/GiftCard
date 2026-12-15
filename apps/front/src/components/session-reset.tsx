"use client";

import { useAppDispatch } from "@hooks/use-app-store";
import { SessionStatus } from "@store/enums/session-status.enum";
import { statusChanged } from "@store/session.slice";
import { useEffect } from "react";
import { api } from "@services/api";

export const SessionReset = () => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(api.util.resetApiState());
    dispatch(statusChanged(SessionStatus.UNKNOWN));
  }, [dispatch]);

  return null;
};
