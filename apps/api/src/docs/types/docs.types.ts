import type { EndpointAccess } from "@docs/enums/endpoint-access.enum";
import type { ErrorCode } from "@common/enums/error-code.enum";
import type { HttpStatus, Type } from "@nestjs/common";

export type EndpointDocs = {
  summary: string;
  description?: string;
  access: EndpointAccess;
  isMutation?: boolean;
  isIdempotent?: boolean;
  status?: HttpStatus;
  response?: Type<unknown>;
  errors?: ErrorCode[];
};
