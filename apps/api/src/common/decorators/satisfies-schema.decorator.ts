import { applyDecorators } from "@nestjs/common";
import { ValidateBy } from "class-validator";
import { Transform } from "class-transformer";

import type { ErrorCode } from "@common/enums/error-code.enum";
import type { ZodType } from "zod";

export const SatisfiesSchema = (
  schema: ZodType<string>,
  errorCode?: ErrorCode,
) =>
  applyDecorators(
    Transform(({ value }: { value: unknown }) => {
      const result = schema.safeParse(value);
      return result.success ? result.data : value;
    }),
    ValidateBy(
      {
        name: "satisfiesSchema",
        validator: {
          validate: (value: unknown) => schema.safeParse(value).success,
          defaultMessage: () => "$property is invalid",
        },
      },
      { context: { errorCode } },
    ),
  );
