import {
  clearPendingMoney,
  readPendingMoney,
} from "@services/helpers/pending-money";
import { savePendingMoney } from "@services/helpers/pending-money";
import { isOutcomeUncertain } from "@services/helpers/is-outcome-uncertain";
import { useGetCurrentUserQuery, useMoveMoneyMutation } from "@services/api";
import { useRef, useState } from "react";

import type { MoneyOperation } from "@services/enums/money-operation.enum";
import type { MoneyReceipt } from "@services/types/money.types";
import type { MoneyRequest } from "@services/types/money.types";

export const useMoneyOperation = <TRequest extends MoneyRequest>(
  operation: TRequest["operation"] & MoneyOperation,
) => {
  const { data: user } = useGetCurrentUserQuery();
  const actorId = user?.id ?? "";
  const [moveMoney] = useMoveMoneyMutation();
  const isSending = useRef(false);
  const [isPending, setIsPending] = useState(false);
  const [receipt, setReceipt] = useState<MoneyReceipt | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [pending, setPending] = useState(
    () => readPendingMoney(actorId, operation) as TRequest | null,
  );
  const [isUncertain, setIsUncertain] = useState(Boolean(pending));

  const settle = () => {
    clearPendingMoney(actorId, operation);
    setPending(null);
    setIsUncertain(false);
  };

  const send = async (request: TRequest): Promise<boolean> => {
    if (isSending.current || !actorId) return false;

    isSending.current = true;
    setIsPending(true);
    setReceipt(null);
    setError(null);
    savePendingMoney(actorId, request);
    setPending(request);
    try {
      setReceipt(await moveMoney(request).unwrap());
      settle();
      return true;
    } catch (failure) {
      setError(failure);
      if (isOutcomeUncertain(failure)) setIsUncertain(true);
      else settle();
      return false;
    } finally {
      isSending.current = false;
      setIsPending(false);
    }
  };

  return {
    pending,
    receipt,
    error,
    isPending,
    isUncertain,
    start: (body: TRequest["body"]) =>
      pending
        ? Promise.resolve(false)
        : send({ operation, key: crypto.randomUUID(), body } as TRequest),
    retry: () => (pending ? send(pending) : Promise.resolve(false)),
    discard: () => {
      settle();
      setError(null);
    },
  };
};
