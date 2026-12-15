import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { SessionService } from "@auth/services/session.service";
import { AuthMetadata } from "@auth/enums/auth-metadata.enum";
import { AuthCookie } from "@auth/enums/auth-cookie.enum";
import { readCookie } from "@auth/helpers/auth-cookies.helper";
import { ErrorCode } from "@common/enums/error-code.enum";
import { Reflector } from "@nestjs/core";
import { AppError } from "@common/errors/app.error";

import type { AuthenticatedRequest } from "@auth/types/auth.types";

@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessionsService: SessionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      AuthMetadata.IS_PUBLIC,
      [context.getHandler(), context.getClass()],
    );
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = await this.sessionsService.authenticate(
      readCookie(request, AuthCookie.ACCESS_TOKEN),
    );
    if (!user) throw new AppError(ErrorCode.UNAUTHENTICATED);

    request.user = user;
    return true;
  }
}
