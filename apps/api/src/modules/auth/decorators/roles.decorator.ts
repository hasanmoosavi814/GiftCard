import { AuthMetadata } from "@auth/enums/auth-metadata.enum";
import { SetMetadata } from "@nestjs/common";

import type { Role } from "@generated/prisma/enums";

export const Roles = (...roles: Role[]) =>
  SetMetadata(AuthMetadata.ROLES, roles);
