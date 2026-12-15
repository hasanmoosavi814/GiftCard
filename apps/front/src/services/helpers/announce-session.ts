import { SESSION_CHANNEL } from "@services/utils/api.constants";

import type { SessionStatus } from "@store/enums/session-status.enum";

export const announceSession = (status: SessionStatus): void => {
  const channel = new BroadcastChannel(SESSION_CHANNEL);
  channel.postMessage(status);
  channel.close();
};
