import { AuthCookie } from "@auth/enums/auth-cookie.enum";
import { AUTH_PATH } from "@auth/utils/auth.constants";
import { API_PATH } from "@common/utils/http.constants";
import { parse } from "cookie";

import type { CookieOptions, Request, Response } from "express";
import type { SessionTokens } from "@auth/types/session.types";

const buildCookieOptions = (secure: boolean, path: string): CookieOptions => ({
  httpOnly: true,
  secure,
  sameSite: "strict",
  path,
});

export const readCookie = (
  request: Request,
  name: AuthCookie,
): string | undefined => parse(request.headers.cookie ?? "")[name];

export const setSessionCookies = (
  response: Response,
  tokens: SessionTokens,
  secure: boolean,
): void => {
  response.cookie(AuthCookie.ACCESS_TOKEN, tokens.accessToken, {
    ...buildCookieOptions(secure, API_PATH),
    expires: tokens.accessExpiresAt,
  });
  response.cookie(AuthCookie.REFRESH_TOKEN, tokens.refreshToken, {
    ...buildCookieOptions(secure, AUTH_PATH),
    expires: tokens.refreshExpiresAt,
  });
};

export const clearSessionCookies = (
  response: Response,
  secure: boolean,
): void => {
  response.clearCookie(
    AuthCookie.ACCESS_TOKEN,
    buildCookieOptions(secure, API_PATH),
  );
  response.clearCookie(
    AuthCookie.REFRESH_TOKEN,
    buildCookieOptions(secure, AUTH_PATH),
  );
};

export const setCsrfCookie = (
  response: Response,
  csrfToken: string,
  secure: boolean,
): void => {
  response.cookie(
    AuthCookie.CSRF_TOKEN,
    csrfToken,
    buildCookieOptions(secure, API_PATH),
  );
};
