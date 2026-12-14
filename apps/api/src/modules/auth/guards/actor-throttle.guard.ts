import { Injectable } from "@nestjs/common";
import { ThrottlerGuard } from "@nestjs/throttler";

import type { AuthenticatedRequest } from "@auth/types/auth.types";
import type { ExecutionContext } from "@nestjs/common";

@Injectable()
export class ActorThrottleGuard extends ThrottlerGuard {
  override canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    return request.user ? super.canActivate(context) : Promise.resolve(true);
  }

  protected override getTracker(
    request: AuthenticatedRequest,
  ): Promise<string> {
    return Promise.resolve(request.user?.id ?? "");
  }
}
