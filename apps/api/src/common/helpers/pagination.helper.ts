import { cursorPositionSchema } from "@common/schemas/pagination.schema";
import { DEFAULT_PAGE_SIZE } from "@common/utils/pagination.constants";
import { ErrorCode } from "@common/enums/error-code.enum";
import { AppError } from "@common/errors/app.error";

import type { PositionFilter } from "@common/types/pagination.types";
import type { PageSelection } from "@common/types/pagination.types";
import type { PagePosition } from "@common/types/pagination.types";
import type { PageQueryDto } from "@common/dto/page-query.dto";
import type { Page } from "@common/types/pagination.types";

const encodeCursor = ({ createdAt, id }: PagePosition): string =>
  Buffer.from(JSON.stringify([createdAt.toISOString(), id])).toString(
    "base64url",
  );

const decodeCursor = (cursor: string): PagePosition =>
  cursorPositionSchema.parse(
    JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")),
  );

const selectOlderThan = ({ createdAt, id }: PagePosition): PositionFilter => ({
  createdAt: { lte: createdAt },
  OR: [{ createdAt: { lt: createdAt } }, { createdAt, id: { lt: id } }],
});

export const readPageQuery = (query: PageQueryDto): PageSelection => {
  const from = query.from ? new Date(query.from) : undefined;
  const to = query.to ? new Date(query.to) : undefined;
  if (from && to && from >= to) throw new AppError(ErrorCode.INVALID_FILTER);

  return {
    limit: query.limit ? Number(query.limit) : DEFAULT_PAGE_SIZE,
    createdAt: { gte: from, lt: to },
    after: query.cursor ? selectOlderThan(decodeCursor(query.cursor)) : {},
  };
};

export const compareNewestFirst = (
  first: PagePosition,
  second: PagePosition,
): number =>
  second.createdAt.getTime() - first.createdAt.getTime() ||
  (first.id < second.id ? 1 : -1);

export const buildPage = <TRecord extends PagePosition, TItem>(
  records: TRecord[],
  limit: number,
  present: (record: TRecord) => TItem,
): Page<TItem> => {
  const visible = records.slice(0, limit);
  const last = visible.at(-1);

  return {
    items: visible.map(present),
    nextCursor: last && records.length > limit ? encodeCursor(last) : null,
  };
};
