import { REPLAYED_HEADER } from "@services/utils/api.constants";

import type { FetchBaseQueryMeta } from "@reduxjs/toolkit/query";
import type { MoneyReceipt } from "@services/types/money.types";
import type { MoneyReceiptDto } from "@giftcard/api-client";

export const readReceipt = (
  receipt: MoneyReceiptDto,
  meta: FetchBaseQueryMeta | undefined,
): MoneyReceipt => ({
  ...receipt,
  isReplay: meta?.response?.headers.get(REPLAYED_HEADER) === "true",
});
