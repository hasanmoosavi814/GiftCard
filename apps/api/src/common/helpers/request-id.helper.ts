import type { Response } from "express";

export const getRequestId = (response: Response): string =>
  String(response.locals.requestId);
