import { CsrfTokenDto, CurrentUserDto } from "@auth/dto/auth-response.dto";
import { EndpointAccess } from "@docs/enums/endpoint-access.enum";
import { BODY_ERRORS } from "@docs/utils/docs.constants";
import { HttpStatus } from "@nestjs/common";
import { ErrorCode } from "@common/enums/error-code.enum";

import type { EndpointDocs } from "@docs/types/docs.types";

export const CSRF_DOCS: EndpointDocs = {
  summary: "Issue a CSRF token",
  description: "Also sets the csrf_token cookie that the token must match.",
  access: EndpointAccess.PUBLIC,
  response: CsrfTokenDto,
};

export const REGISTER_DOCS: EndpointDocs = {
  summary: "Register a user with an empty wallet and sign in",
  description:
    "Sets the access_token and refresh_token cookies. 10 requests per minute.",
  access: EndpointAccess.PUBLIC,
  isMutation: true,
  status: HttpStatus.CREATED,
  response: CurrentUserDto,
  errors: [...BODY_ERRORS, ErrorCode.EMAIL_UNAVAILABLE],
};

export const LOGIN_DOCS: EndpointDocs = {
  summary: "Sign in",
  description:
    "Sets the access_token and refresh_token cookies. 10 requests per minute.",
  access: EndpointAccess.PUBLIC,
  isMutation: true,
  response: CurrentUserDto,
  errors: [...BODY_ERRORS, ErrorCode.INVALID_CREDENTIALS],
};

export const REFRESH_DOCS: EndpointDocs = {
  summary: "Replace both session cookies",
  description:
    "Each refresh token works once. Reusing an old one revokes its session, so never send two refresh requests at the same time.",
  access: EndpointAccess.REFRESH,
  isMutation: true,
  response: CurrentUserDto,
};

export const LOGOUT_DOCS: EndpointDocs = {
  summary: "Revoke the current session",
  description: "Takes effect immediately and succeeds without a session too.",
  access: EndpointAccess.PUBLIC,
  isMutation: true,
  status: HttpStatus.NO_CONTENT,
};

export const ME_DOCS: EndpointDocs = {
  summary: "Read the signed-in user",
  access: EndpointAccess.SIGNED_IN,
  response: CurrentUserDto,
};
