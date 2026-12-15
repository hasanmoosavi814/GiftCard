import { createParamDecorator, ExecutionContext } from "@nestjs/common";

import type { AuthenticatedRequest } from "@auth/types/auth.types";
import type { AuthenticatedUser } from "@giftcard/types";

export const CurrentUser = createParamDecorator(
  (
    _options: unknown,
    context: ExecutionContext,
  ): AuthenticatedUser | undefined =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().user,
);
