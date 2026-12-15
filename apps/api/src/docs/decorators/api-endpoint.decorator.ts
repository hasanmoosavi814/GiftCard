import { ApiExtraModels, ApiHeader, ApiOperation } from "@nestjs/swagger";
import { ACCESS_SECURITY, ACCESS_ERRORS } from "@docs/utils/docs.constants";
import { COMMON_ERRORS, MUTATION_ERRORS } from "@docs/utils/docs.constants";
import { applyDecorators, HttpStatus } from "@nestjs/common";
import { buildErrorResponses } from "@docs/helpers/error-docs.helper";
import { ErrorResponseDto } from "@docs/dto/error-response.dto";
import { SecurityScheme } from "@docs/enums/security-scheme.enum";
import { ApiResponse } from "@nestjs/swagger";
import { HttpHeader } from "@common/enums/http-header.enum";
import { EXAMPLE_ID } from "@docs/utils/docs.constants";

import type { EndpointDocs } from "@docs/types/docs.types";

export const ApiEndpoint = ({
  summary,
  description,
  access,
  isMutation = false,
  isIdempotent = false,
  status = HttpStatus.OK,
  response,
  errors = [],
}: EndpointDocs) => {
  const schemes = isMutation
    ? [...ACCESS_SECURITY[access], SecurityScheme.CSRF]
    : ACCESS_SECURITY[access];

  return applyDecorators(
    ApiExtraModels(ErrorResponseDto),
    ApiOperation({
      summary,
      description,
      security: schemes.length
        ? [Object.fromEntries(schemes.map((scheme) => [scheme, []]))]
        : [],
    }),
    ApiResponse({
      status,
      description: summary,
      type: response,
      headers: isIdempotent
        ? {
            [HttpHeader.IDEMPOTENCY_REPLAYED]: {
              description:
                "true when this is the stored result of an earlier request.",
              schema: { type: "string", enum: ["true"] },
            },
          }
        : undefined,
    }),
    ...(isIdempotent
      ? [
          ApiHeader({
            name: HttpHeader.IDEMPOTENCY_KEY,
            required: true,
            description: "UUID of this logical request. Repeat it on retries.",
            schema: { type: "string", format: "uuid" },
            example: EXAMPLE_ID,
          }),
        ]
      : []),
    ...buildErrorResponses([
      ...errors,
      ...ACCESS_ERRORS[access],
      ...(isMutation ? MUTATION_ERRORS : []),
      ...COMMON_ERRORS,
    ]),
  );
};
