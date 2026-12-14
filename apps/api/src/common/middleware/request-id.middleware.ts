import { SAFE_REQUEST_ID_PATTERN } from "@common/utils/http.constants";
import { HttpHeader } from "@common/enums/http-header.enum";
import { randomUUID } from "node:crypto";

import type { NextFunction, Request, Response } from "express";

export const assignRequestId = (
  request: Request,
  response: Response,
  next: NextFunction,
): void => {
  const suppliedId = request.get(HttpHeader.REQUEST_ID) ?? "";
  const requestId = SAFE_REQUEST_ID_PATTERN.test(suppliedId)
    ? suppliedId
    : randomUUID();

  response.locals.requestId = requestId;
  response.setHeader(HttpHeader.REQUEST_ID, requestId);
  next();
};
