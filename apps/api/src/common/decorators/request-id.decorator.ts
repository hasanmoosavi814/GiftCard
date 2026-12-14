import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import { getRequestId } from "@common/helpers/request-id.helper";

import type { Response } from "express";

export const RequestId = createParamDecorator(
  (_options: unknown, context: ExecutionContext): string =>
    getRequestId(context.switchToHttp().getResponse<Response>()),
);
