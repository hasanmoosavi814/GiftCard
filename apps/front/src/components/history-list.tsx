"use client";

import { useGetHistoryInfiniteQuery } from "@services/api";
import { PANEL_STYLE } from "@components/utils/style.constants";
import { PANEL_TITLE_STYLE } from "@components/utils/style.constants";
import { useErrorMessage } from "@hooks/use-error-message";
import { useTranslations } from "next-intl";
import { EmptyState, Spinner } from "@giftcard/ui";
import { HistoryRow } from "@components/history-row";
import { FormAlert } from "@components/form-alert";
import { Button } from "@components/button";

export const HistoryList = () => {
  const t = useTranslations("wallet.history");
  const readErrorMessage = useErrorMessage();
  const {
    data,
    error,
    isLoading,
    isFetching,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
    refetch,
  } = useGetHistoryInfiniteQuery();
  const entries = data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <section
      aria-labelledby="history-title"
      aria-busy={isFetching}
      className={PANEL_STYLE}
    >
      <h2 id="history-title" className={PANEL_TITLE_STYLE}>
        {t("title")}
      </h2>
      {isLoading ? <Spinner label={t("loading")} /> : null}
      {!data && error && !isFetching ? (
        <div className="flex flex-col items-start gap-3">
          <FormAlert>{readErrorMessage(error)}</FormAlert>
          <Button isQuiet onClick={() => void refetch()}>
            {t("retry")}
          </Button>
        </div>
      ) : null}
      {data && entries.length === 0 ? (
        <EmptyState
          title={t("emptyTitle")}
          description={t("emptyHint")}
          className="border-border-gray"
        />
      ) : null}
      {entries.length > 0 ? (
        <ul className="flex flex-col">
          {entries.map((entry) => (
            <HistoryRow key={entry.transactionId} entry={entry} />
          ))}
        </ul>
      ) : null}
      {isFetchNextPageError && error ? (
        <FormAlert>{readErrorMessage(error)}</FormAlert>
      ) : null}
      {hasNextPage ? (
        <Button
          isQuiet
          isPending={isFetchingNextPage}
          className="self-start"
          onClick={() => void fetchNextPage()}
        >
          {isFetchingNextPage ? t("loadingMore") : t("more")}
        </Button>
      ) : null}
    </section>
  );
};
