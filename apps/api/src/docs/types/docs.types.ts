import type { HttpStatus, Type } from "@nestjs/common";
import type { EndpointAccess } from "@docs/enums/endpoint-access.enum";
import type { ErrorCode } from "@common/enums/error-code.enum";

export type EndpointDocs = {
  summary: string;
  status?: HttpStatus;
  errors?: ErrorCode[];
  isMutation?: boolean;
  description?: string;
  isIdempotent?: boolean;
  access: EndpointAccess;
  response?: Type<unknown>;
};
