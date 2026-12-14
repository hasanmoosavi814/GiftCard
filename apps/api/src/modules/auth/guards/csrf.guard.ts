import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { SAFE_HTTP_METHODS } from "@common/utils/http.constants";
import { areTokensEqual } from "@auth/helpers/token.helper";
import { ConfigService } from "@nestjs/config";
import { readCookie } from "@auth/helpers/auth-cookies.helper";
import { AuthCookie } from "@auth/enums/auth-cookie.enum";
import { HttpHeader } from "@common/enums/http-header.enum";
import { ErrorCode } from "@common/enums/error-code.enum";
import { ConfigKey } from "@config/enums/config-key.enum";
import { AppError } from "@common/errors/app.error";

import type { AppConfig } from "@config/types/config.types";
import type { Request } from "express";

@Injectable()
export class CsrfGuard implements CanActivate {
  private readonly allowedOrigins: string[];

  constructor(configService: ConfigService) {
    const { corsOrigins, docsOrigin } = configService.getOrThrow<AppConfig>(
      ConfigKey.APP,
    );
    this.allowedOrigins = docsOrigin
      ? [...corsOrigins, docsOrigin]
      : corsOrigins;
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (SAFE_HTTP_METHODS.includes(request.method)) return true;

    if (!this.allowedOrigins.includes(request.get(HttpHeader.ORIGIN) ?? ""))
      throw new AppError(ErrorCode.FORBIDDEN);

    const cookieToken = readCookie(request, AuthCookie.CSRF_TOKEN);
    const headerToken = request.get(HttpHeader.CSRF_TOKEN);
    if (
      !cookieToken ||
      !headerToken ||
      !areTokensEqual(cookieToken, headerToken)
    )
      throw new AppError(ErrorCode.CSRF_INVALID);

    return true;
  }
}
