import { SatisfiesSchema } from "@common/decorators/satisfies-schema.decorator";
import { applyDecorators } from "@nestjs/common";
import { IsOptional } from "class-validator";
import { ErrorCode } from "@common/enums/error-code.enum";

import type { ZodType } from "zod";

export const IsFilter = (schema: ZodType<string>) =>
  applyDecorators(
    IsOptional(),
    SatisfiesSchema(schema, ErrorCode.INVALID_FILTER),
  );
