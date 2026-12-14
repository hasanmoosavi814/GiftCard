import { ApiResponse, getSchemaPath } from "@nestjs/swagger";
import { ErrorResponseDto } from "@docs/dto/error-response.dto";
import { FRIENDLY_ERRORS } from "@giftcard/config";
import { HttpStatus } from "@nestjs/common";
import { EXAMPLE_ID } from "@docs/utils/docs.constants";

import type { ErrorCode } from "@common/enums/error-code.enum";

const readStatus = (code: ErrorCode): number =>
  FRIENDLY_ERRORS[code].httpStatus ?? HttpStatus.INTERNAL_SERVER_ERROR;

const describeCodes = (status: number, codes: ErrorCode[]) =>
  ApiResponse({
    status,
    description: codes.join(", "),
    content: {
      "application/json": {
        schema: { $ref: getSchemaPath(ErrorResponseDto) },
        examples: Object.fromEntries(
          codes.map((code) => [
            code,
            {
              value: {
                code,
                message: FRIENDLY_ERRORS[code].message,
                requestId: EXAMPLE_ID,
              },
            },
          ]),
        ),
      },
    },
  });

export const buildErrorResponses = (codes: ErrorCode[]): MethodDecorator[] => {
  const uniqueCodes = [...new Set(codes)];
  const statuses = [...new Set(uniqueCodes.map(readStatus))];

  return statuses.map((status) =>
    describeCodes(
      status,
      uniqueCodes.filter((code) => readStatus(code) === status),
    ),
  );
};
