import { UNMATCHED_ROUTE } from "@common/utils/log.constants";
import { getRequestId } from "@common/helpers/request-id.helper";

import type { AuthenticatedUser } from "@giftcard/types";
import type { Request, Response } from "express";
import type { RequestLog } from "@common/types/log.types";
import type { ErrorCode } from "@common/enums/error-code.enum";

const readRoute = (request: Request): string => {
  const route: unknown = request.route;
  return typeof route === "object" &&
    route !== null &&
    "path" in route &&
    typeof route.path === "string" &&
    route.path.startsWith("/")
    ? route.path
    : UNMATCHED_ROUTE;
};

export const rememberErrorCode = (
  response: Response,
  errorCode: ErrorCode,
): void => {
  response.locals.errorCode = errorCode;
};

export const describeRequest = (
  request: Request & { user?: AuthenticatedUser },
  response: Response,
): RequestLog => ({
  requestId: getRequestId(response),
  method: request.method,
  route: readRoute(request),
  status: response.statusCode,
  actorId: request.user?.id,
  errorCode: response.locals.errorCode as ErrorCode | undefined,
});
