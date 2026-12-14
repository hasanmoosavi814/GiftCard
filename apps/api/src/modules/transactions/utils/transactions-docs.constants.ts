import { HistoryPageDto } from "@transactions/dto/transaction-response.dto";
import { MoneyReceiptDto } from "@transactions/dto/transaction-response.dto";
import { LIST_ERRORS, MONEY_ERRORS } from "@docs/utils/docs.constants";
import { EndpointAccess } from "@docs/enums/endpoint-access.enum";
import { HttpStatus } from "@nestjs/common";
import { ErrorCode } from "@common/enums/error-code.enum";

import type { EndpointDocs } from "@docs/types/docs.types";

export const HISTORY_DOCS: EndpointDocs = {
  summary: "List own top-ups and transfers, newest first",
  access: EndpointAccess.USER,
  response: HistoryPageDto,
  errors: [...LIST_ERRORS, ErrorCode.NOT_FOUND],
};

export const TOP_UP_DOCS: EndpointDocs = {
  summary: "Add demo funds to the own wallet (sandbox, no real payment)",
  description:
    "Only when DEMO_TOP_UP_ENABLED is true. At most 1000 DEMO per request and 5000 DEMO per UTC day. LIMIT_EXCEEDED is stored for its key. 30 requests per minute.",
  access: EndpointAccess.USER,
  isMutation: true,
  isIdempotent: true,
  status: HttpStatus.CREATED,
  response: MoneyReceiptDto,
  errors: [
    ...MONEY_ERRORS,
    ErrorCode.DEMO_DISABLED,
    ErrorCode.LIMIT_EXCEEDED,
    ErrorCode.NOT_FOUND,
  ],
};

export const TRANSFER_DOCS: EndpointDocs = {
  summary: "Send demo funds to another user",
  description:
    "The sender is always the signed-in user. RECIPIENT_UNAVAILABLE, INSUFFICIENT_FUNDS and BALANCE_LIMIT are stored for their key. 30 requests per minute.",
  access: EndpointAccess.USER,
  isMutation: true,
  isIdempotent: true,
  status: HttpStatus.CREATED,
  response: MoneyReceiptDto,
  errors: [
    ...MONEY_ERRORS,
    ErrorCode.SELF_TRANSFER,
    ErrorCode.RECIPIENT_UNAVAILABLE,
    ErrorCode.INSUFFICIENT_FUNDS,
    ErrorCode.BALANCE_LIMIT,
    ErrorCode.NOT_FOUND,
  ],
};
