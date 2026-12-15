import { TransactionDirection } from "@services/enums/transaction-direction.enum";
import { HistoryEntryKind } from "@components/enums/history-entry-kind.enum";
import { MoneyOperation } from "@services/enums/money-operation.enum";

import type { HistoryItemDto } from "@giftcard/api-client";

export const readEntryKind = ({
  type,
  direction,
}: HistoryItemDto): HistoryEntryKind => {
  if (type === MoneyOperation.TOP_UP) return HistoryEntryKind.TOP_UP;
  return direction === TransactionDirection.OUTGOING
    ? HistoryEntryKind.SENT
    : HistoryEntryKind.RECEIVED;
};
