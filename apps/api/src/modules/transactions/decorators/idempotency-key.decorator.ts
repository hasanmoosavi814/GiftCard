import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import { idempotencyKeySchema } from "@transactions/schemas/idempotency.schema";
import { HttpHeader } from "@common/enums/http-header.enum";
import { ErrorCode } from "@common/enums/error-code.enum";
import { AppError } from "@common/errors/app.error";

import type { Request } from "express";

export const IdempotencyKey = createParamDecorator(
  (_options: unknown, context: ExecutionContext): string => {
    const request = context.switchToHttp().getRequest<Request>();
    const key = idempotencyKeySchema.safeParse(
      request.get(HttpHeader.IDEMPOTENCY_KEY),
    );
    if (!key.success) throw new AppError(ErrorCode.IDEMPOTENCY_KEY_REQUIRED);

    return key.data;
  },
);
