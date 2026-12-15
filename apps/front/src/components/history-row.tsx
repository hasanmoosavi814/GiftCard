"use client";

import { TransactionDirection } from "@services/enums/transaction-direction.enum";
import { useFormatter, useTranslations } from "next-intl";
import { readEntryKind } from "@components/helpers/read-entry-kind";
import { isolateLtr } from "@i18n/helpers/isolate-ltr";
import { useDemoAmount } from "@hooks/use-demo-amount";
import { HISTORY_DATE_FORMAT } from "@components/utils/wallet.constants";

import type { HistoryRowProps } from "@components/types/component.types";

export const HistoryRow = ({ entry }: HistoryRowProps) => {
  const t = useTranslations("wallet.history");
  const format = useFormatter();
  const formatAmount = useDemoAmount();
  const isOutgoing = entry.direction === TransactionDirection.OUTGOING;
  const amount = formatAmount(entry.amountMinor);

  return (
    <li className="flex items-start justify-between gap-4 border-b border-border-gray py-3 last:border-b-0">
      <div className="flex min-w-0 flex-col gap-1">
        <span className="font-medium">{t(readEntryKind(entry))}</span>
        <time
          dateTime={entry.createdAt}
          className="text-sm text-super-dark-gray"
        >
          {format.dateTime(new Date(entry.createdAt), {
            ...HISTORY_DATE_FORMAT,
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          })}
        </time>
        <span className="text-xs wrap-anywhere text-super-dark-gray">
          {t("transactionId", { id: isolateLtr(entry.transactionId) })}
        </span>
      </div>
      <span className="shrink-0 font-medium tabular-nums">
        <bdi>
          {isOutgoing ? t("outgoing", { amount }) : t("incoming", { amount })}
        </bdi>
      </span>
    </li>
  );
};
