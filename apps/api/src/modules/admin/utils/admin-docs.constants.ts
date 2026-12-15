import { DirectoryPageDto } from "@admin/dto/directory-response.dto";
import { EndpointAccess } from "@docs/enums/endpoint-access.enum";
import { LedgerPageDto } from "@transactions";
import { LIST_ERRORS } from "@docs/utils/docs.constants";

import type { EndpointDocs } from "@docs/types/docs.types";

export const LIST_USERS_DOCS: EndpointDocs = {
  summary: "List users with their wallet balance, newest first",
  description: "Every read is stored as an audit event.",
  access: EndpointAccess.ADMIN,
  response: DirectoryPageDto,
  errors: LIST_ERRORS,
};

export const LIST_TRANSACTIONS_DOCS: EndpointDocs = {
  summary: "List all transactions, newest first",
  description: "Every read is stored as an audit event.",
  access: EndpointAccess.ADMIN,
  response: LedgerPageDto,
  errors: LIST_ERRORS,
};
