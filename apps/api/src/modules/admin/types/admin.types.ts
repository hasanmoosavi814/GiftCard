import type { DIRECTORY_USER_SELECT } from "@admin/utils/admin.constants";
import type { Currency, Role, UserStatus } from "@generated/prisma/enums";
import type { Prisma } from "@generated/prisma/client";

export type AdminReader = { actorId: string; requestId: string };

export type DirectoryRecord = Prisma.UserGetPayload<{
  select: typeof DIRECTORY_USER_SELECT;
}>;

export type DirectoryUser = {
  id: string;
  email: string;
  role: Role;
  status: UserStatus;
  createdAt: string;
  wallet: { id: string; balanceMinor: string; currency: Currency } | null;
};
