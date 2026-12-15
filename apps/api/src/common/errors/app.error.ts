import { HttpException, HttpStatus } from "@nestjs/common";
import { FRIENDLY_ERRORS } from "@giftcard/config";

import type { ErrorCode } from "@common/enums/error-code.enum";

export class AppError extends HttpException {
  constructor(
    readonly code: ErrorCode,
    cause?: unknown,
  ) {
    const { message, httpStatus } = FRIENDLY_ERRORS[code];
    super({ code, message }, httpStatus ?? HttpStatus.INTERNAL_SERVER_ERROR, {
      cause,
    });
  }
}
