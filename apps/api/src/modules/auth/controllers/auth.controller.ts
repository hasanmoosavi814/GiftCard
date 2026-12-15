import { Get, HttpCode, HttpStatus, Post } from "@nestjs/common";
import { Body, Controller, Req, Res } from "@nestjs/common";
import { LOGIN_DOCS, REFRESH_DOCS } from "@auth/utils/auth-docs.constants";
import { CSRF_DOCS, REGISTER_DOCS } from "@auth/utils/auth-docs.constants";
import { CREDENTIAL_RATE_LIMIT } from "@auth/utils/auth.constants";
import { LOGOUT_DOCS, ME_DOCS } from "@auth/utils/auth-docs.constants";
import { clearSessionCookies } from "@auth/helpers/auth-cookies.helper";
import { REFRESH_RATE_LIMIT } from "@auth/utils/auth.constants";
import { setSessionCookies } from "@auth/helpers/auth-cookies.helper";
import { RotationOutcome } from "@auth/enums/rotation-outcome.enum";
import { createCsrfToken } from "@auth/helpers/token.helper";
import { SessionService } from "@auth/services/session.service";
import { setCsrfCookie } from "@auth/helpers/auth-cookies.helper";
import { ConfigService } from "@nestjs/config";
import { RegisterDto } from "@auth/dto/register.dto";
import { CurrentUser } from "@auth/decorators/current-user.decorator";
import { ApiEndpoint } from "@docs/decorators/api-endpoint.decorator";
import { AuthService } from "@auth/services/auth.service";
import { readCookie } from "@auth/helpers/auth-cookies.helper";
import { AuthCookie } from "@auth/enums/auth-cookie.enum";
import { ErrorCode } from "@common/enums/error-code.enum";
import { ConfigKey } from "@config/enums/config-key.enum";
import { AuthRoute } from "@auth/enums/auth-route.enum";
import { AppError } from "@common/errors/app.error";
import { LoginDto } from "@auth/dto/login.dto";
import { Throttle } from "@nestjs/throttler";
import { ApiTags } from "@nestjs/swagger";
import { DocsTag } from "@docs/enums/docs-tag.enum";
import { Public } from "@auth/decorators/public.decorator";

import type { CsrfTokenResponse } from "@auth/types/auth.types";
import type { AuthenticatedUser } from "@giftcard/types";
import type { Request, Response } from "express";
import type { AppConfig } from "@config/types/config.types";

@ApiTags(DocsTag.AUTH)
@Controller(AuthRoute.ROOT)
export class AuthController {
  private readonly secureCookies: boolean;

  constructor(
    private readonly authService: AuthService,
    private readonly sessionsService: SessionService,
    configService: ConfigService,
  ) {
    this.secureCookies = configService.getOrThrow<AppConfig>(
      ConfigKey.APP,
    ).secureCookies;
  }

  @Public()
  @ApiEndpoint(CSRF_DOCS)
  @Get(AuthRoute.CSRF)
  issueCsrfToken(
    @Res({ passthrough: true }) response: Response,
  ): CsrfTokenResponse {
    const csrfToken = createCsrfToken();
    setCsrfCookie(response, csrfToken, this.secureCookies);
    return { csrfToken };
  }

  @Public()
  @Throttle(CREDENTIAL_RATE_LIMIT)
  @ApiEndpoint(REGISTER_DOCS)
  @Post(AuthRoute.REGISTER)
  async register(
    @Body() credentials: RegisterDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthenticatedUser> {
    const { user, tokens } = await this.authService.register(credentials);
    setSessionCookies(response, tokens, this.secureCookies);
    return user;
  }

  @Public()
  @Throttle(CREDENTIAL_RATE_LIMIT)
  @HttpCode(HttpStatus.OK)
  @ApiEndpoint(LOGIN_DOCS)
  @Post(AuthRoute.LOGIN)
  async login(
    @Body() credentials: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthenticatedUser> {
    const { user, tokens } = await this.authService.login(credentials);
    setSessionCookies(response, tokens, this.secureCookies);
    return user;
  }

  @Public()
  @Throttle(REFRESH_RATE_LIMIT)
  @HttpCode(HttpStatus.OK)
  @ApiEndpoint(REFRESH_DOCS)
  @Post(AuthRoute.REFRESH)
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthenticatedUser> {
    const rotation = await this.sessionsService.rotate(
      readCookie(request, AuthCookie.REFRESH_TOKEN),
    );
    if (rotation.outcome === RotationOutcome.REJECTED)
      clearSessionCookies(response, this.secureCookies);
    if (rotation.outcome !== RotationOutcome.ROTATED)
      throw new AppError(ErrorCode.UNAUTHENTICATED);

    setSessionCookies(response, rotation.tokens, this.secureCookies);
    return rotation.user;
  }

  @Public()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiEndpoint(LOGOUT_DOCS)
  @Post(AuthRoute.LOGOUT)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.sessionsService.revoke(
      readCookie(request, AuthCookie.REFRESH_TOKEN),
      readCookie(request, AuthCookie.ACCESS_TOKEN),
    );
    clearSessionCookies(response, this.secureCookies);
  }

  @ApiEndpoint(ME_DOCS)
  @Get(AuthRoute.ME)
  me(@CurrentUser() user: AuthenticatedUser): AuthenticatedUser {
    return user;
  }
}
