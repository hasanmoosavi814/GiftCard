import { RETRY_BASE_DELAY_MS } from "@transactions/utils/transactions.constants";
import { setTimeout as wait } from "node:timers/promises";
import { randomInt } from "node:crypto";

export const waitBeforeRetry = async (attempt: number): Promise<void> => {
  const longestDelay = RETRY_BASE_DELAY_MS * 2 ** attempt;
  await wait(randomInt(RETRY_BASE_DELAY_MS, longestDelay + 1));
};
