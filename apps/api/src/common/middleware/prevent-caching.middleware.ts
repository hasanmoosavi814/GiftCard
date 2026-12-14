import { DISABLED_CACHE } from "@common/utils/http.constants";
import { HttpHeader } from "@common/enums/http-header.enum";

import type { NextFunction, Request, Response } from "express";

export const preventCaching = (
  _request: Request,
  response: Response,
  next: NextFunction,
): void => {
  response.setHeader(HttpHeader.CACHE_CONTROL, DISABLED_CACHE);
  next();
};
