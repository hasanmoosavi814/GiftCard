import { RefreshOutcome } from "@services/enums/refresh-outcome.enum";
import { refreshSession } from "@services/helpers/refresh-session";
import { readErrorCode } from "@services/helpers/read-error-code";
import { SessionStatus } from "@store/enums/session-status.enum";
import { statusChanged } from "@store/session.slice";
import { sendWithCsrf } from "@services/helpers/send-with-csrf";
import { ErrorCode } from "@giftcard/types";

import type { ApiQuery } from "@services/types/api.types";

export const sessionQuery: ApiQuery = async (args, api, extraOptions) => {
  const result = await sendWithCsrf(args, api, extraOptions);
  if (readErrorCode(result.error) !== ErrorCode.UNAUTHENTICATED) return result;

  const outcome = await refreshSession(async (request) =>
    sendWithCsrf(request, api, extraOptions),
  );
  if (outcome === RefreshOutcome.RENEWED)
    return sendWithCsrf(args, api, extraOptions);
  if (outcome === RefreshOutcome.ENDED)
    api.dispatch(statusChanged(SessionStatus.EXPIRED));

  return result;
};
