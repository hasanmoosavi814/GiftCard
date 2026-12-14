import { EndpointAccess } from "@docs/enums/endpoint-access.enum";
import { ErrorCode } from "@common/enums/error-code.enum";
import { WalletDto } from "@wallet/dto/wallet-response.dto";

import type { EndpointDocs } from "@docs/types/docs.types";

export const OWN_WALLET_DOCS: EndpointDocs = {
  summary: "Read the own wallet balance",
  access: EndpointAccess.USER,
  response: WalletDto,
  errors: [ErrorCode.NOT_FOUND],
};
