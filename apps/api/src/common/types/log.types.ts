import type { ErrorCode } from "@common/enums/error-code.enum";

export type RequestLog = {
  requestId: string;
  method: string;
  route: string;
  status: number;
  actorId?: string;
  errorCode?: ErrorCode;
};
