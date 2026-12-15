import { RefreshOutcome } from "@services/enums/refresh-outcome.enum";
import { readErrorCode } from "@services/helpers/read-error-code";
import { AuthEndpoint } from "@services/enums/auth-endpoint.enum";
import { REFRESH_LOCK } from "@services/utils/api.constants";
import { ErrorCode } from "@giftcard/types";

import type { SendRequest } from "@services/types/api.types";

const readOutcome = (error: unknown): RefreshOutcome => {
  if (!error) return RefreshOutcome.RENEWED;

  return readErrorCode(error) === ErrorCode.UNAUTHENTICATED
    ? RefreshOutcome.ENDED
    : RefreshOutcome.UNAVAILABLE;
};

const refreshUnlessRenewed = async (
  send: SendRequest,
): Promise<RefreshOutcome> => {
  const current = readOutcome((await send(AuthEndpoint.ME)).error);
  if (current !== RefreshOutcome.ENDED) return current;

  const refreshed = await send({ url: AuthEndpoint.REFRESH, method: "POST" });
  return readOutcome(refreshed.error);
};

const runAcrossTabs = (
  work: () => Promise<RefreshOutcome>,
): Promise<RefreshOutcome> =>
  "locks" in navigator ? navigator.locks.request(REFRESH_LOCK, work) : work();

let pendingRefresh: Promise<RefreshOutcome> | null = null;

export const refreshSession = (send: SendRequest): Promise<RefreshOutcome> =>
  (pendingRefresh ??= runAcrossTabs(() => refreshUnlessRenewed(send)).finally(
    () => {
      pendingRefresh = null;
    },
  ));
