import { UserStatus } from "@generated/prisma/enums";

import type { AccessClaims } from "@auth/types/session.types";

export const buildActiveSessionFilter = ({ sub, sid }: AccessClaims) => ({
  id: sid,
  userId: sub,
  revokedAt: null,
  expiresAt: { gt: new Date() },
  user: { status: UserStatus.ACTIVE },
});
