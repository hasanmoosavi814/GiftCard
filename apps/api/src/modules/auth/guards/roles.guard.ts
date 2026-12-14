import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { AuthMetadata } from "@auth/enums/auth-metadata.enum";
import { ErrorCode } from "@common/enums/error-code.enum";
import { Reflector } from "@nestjs/core";
import { AppError } from "@common/errors/app.error";

import type { AuthenticatedRequest } from "@auth/types/auth.types";
import type { Role } from "@generated/prisma/enums";

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const allowedRoles = this.reflector.getAllAndOverride<Role[] | undefined>(
      AuthMetadata.ROLES,
      [context.getHandler(), context.getClass()],
    );
    if (!allowedRoles) return true;

    const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!user || !allowedRoles.includes(user.role))
      throw new AppError(ErrorCode.FORBIDDEN);

    return true;
  }
}
