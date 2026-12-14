import { serializeMinorUnits } from "@common/helpers/minor-units.helper";

import type { DirectoryRecord } from "@admin/types/admin.types";
import type { DirectoryUser } from "@admin/types/admin.types";

export const presentDirectoryUser = ({
  wallet,
  createdAt,
  ...user
}: DirectoryRecord): DirectoryUser => ({
  id: user.id,
  email: user.email,
  role: user.role,
  status: user.status,
  createdAt: createdAt.toISOString(),
  wallet: wallet && {
    id: wallet.id,
    balanceMinor: serializeMinorUnits(wallet.balance),
    currency: wallet.currency,
  },
});
