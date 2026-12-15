import { ArgumentsHost, Catch, ExceptionFilter, Logger } from "@nestjs/common";
import { REJECTED_ACCESS_STATUSES } from "@common/utils/error.constants";
import { describeErrorSafely } from "@common/helpers/error.helper";
import { rememberErrorCode } from "@common/helpers/request-log.helper";
import { describeRequest } from "@common/helpers/request-log.helper";
import { ERROR_MESSAGES } from "@giftcard/config";
import { classifyError } from "@common/helpers/error.helper";
import { HttpStatus } from "@nestjs/common";
import { LogEvent } from "@common/enums/log-event.enum";

import type { Request, Response } from "express";

@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpErrorFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();
    const { status, code } = classifyError(exception);

    response.status(status);
    rememberErrorCode(response, code);
    const details = describeRequest(http.getRequest<Request>(), response);

    if (status >= Number(HttpStatus.INTERNAL_SERVER_ERROR))
      this.logger.error(LogEvent.REQUEST_FAILED, {
        ...details,
        error: describeErrorSafely(exception),
      });
    if (REJECTED_ACCESS_STATUSES.includes(status))
      this.logger.warn(LogEvent.ACCESS_REJECTED, details);

    response.json({
      code,
      message: ERROR_MESSAGES[code],
      requestId: details.requestId,
    });
  }
}
