import { ArgumentsHost, Catch, ExceptionFilter, Logger } from "@nestjs/common";
import {
  classifyError,
  describeErrorSafely,
} from "@common/helpers/error.helper";
import { ERROR_MESSAGES } from "@giftcard/config";
import { getRequestId } from "@common/helpers/request-id.helper";
import { HttpStatus } from "@nestjs/common";

import type { Response } from "express";

@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpErrorFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const requestId = getRequestId(response);
    const { status, code } = classifyError(exception);

    if (status >= Number(HttpStatus.INTERNAL_SERVER_ERROR))
      this.logger.error(
        `${code} requestId=${requestId} ${describeErrorSafely(exception)}`,
      );

    response
      .status(status)
      .json({ code, message: ERROR_MESSAGES[code], requestId });
  }
}
