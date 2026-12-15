import { PENDING_MONEY_PREFIX } from "@services/utils/api.constants";
import { MINOR_UNITS_PATTERN } from "@services/utils/api.constants";
import { MoneyOperation } from "@services/enums/money-operation.enum";
import { UUID_PATTERN } from "@services/utils/api.constants";

import type { MoneyRequest } from "@services/types/money.types";

const storageKey = (actorId: string, operation: MoneyOperation) =>
  `${PENDING_MONEY_PREFIX}${actorId}:${operation}`;

const isMoneyRequest = (
  value: unknown,
  operation: MoneyOperation,
): value is MoneyRequest => {
  if (typeof value !== "object" || value === null) return false;
  const { operation: stored, key, body } = value as Partial<MoneyRequest>;
  if (stored !== operation || typeof key !== "string") return false;
  if (!UUID_PATTERN.test(key) || typeof body !== "object" || !body)
    return false;
  if (!MINOR_UNITS_PATTERN.test(String(body.amountMinor))) return false;

  return (
    operation === MoneyOperation.TOP_UP ||
    ("recipientEmail" in body && typeof body.recipientEmail === "string")
  );
};

export const readPendingMoney = (
  actorId: string,
  operation: MoneyOperation,
): MoneyRequest | null => {
  try {
    const stored = sessionStorage.getItem(storageKey(actorId, operation));
    const parsed: unknown = stored ? JSON.parse(stored) : null;
    return isMoneyRequest(parsed, operation) ? parsed : null;
  } catch {
    return null;
  }
};

export const savePendingMoney = (actorId: string, request: MoneyRequest) => {
  try {
    sessionStorage.setItem(
      storageKey(actorId, request.operation),
      JSON.stringify(request),
    );
  } catch {
    return;
  }
};

export const clearPendingMoney = (
  actorId: string,
  operation: MoneyOperation,
) => {
  try {
    sessionStorage.removeItem(storageKey(actorId, operation));
  } catch {
    return;
  }
};

export const clearAllPendingMoney = () => {
  try {
    Object.keys(sessionStorage)
      .filter((key) => key.startsWith(PENDING_MONEY_PREFIX))
      .forEach((key) => sessionStorage.removeItem(key));
  } catch {
    return;
  }
};
