import { HttpStatus, Logger } from "@nestjs/common";
import { describeRequest } from "@common/helpers/request-log.helper";
import { LogContext } from "@common/enums/log-context.enum";
import { LogEvent } from "@common/enums/log-event.enum";

import type { NextFunction, Request, Response } from "express";

export const createRequestLogger = (quietRoute: string) => {
  const logger = new Logger(LogContext.HTTP);

  return (request: Request, response: Response, next: NextFunction): void => {
    const startedAt = performance.now();

    response.once("close", () => {
      const details = describeRequest(request, response);
      const isQuiet =
        details.route === quietRoute &&
        details.status < Number(HttpStatus.BAD_REQUEST);
      if (isQuiet) return;

      logger.log(LogEvent.REQUEST_COMPLETED, {
        ...details,
        durationMs: Math.round(performance.now() - startedAt),
        isAborted: !response.writableFinished,
      });
    });
    next();
  };
};
