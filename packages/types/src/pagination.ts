/** Offset pagination arguments accepted by every list query. */
export interface PaginationArgs {
  skip?: number;
  take?: number;
}

/** Envelope returned by every paginated list query. */
export interface Paginated<TNode> {
  nodes: TNode[];
  totalCount: number;
  hasMore: boolean;
}

export type SortDirection = "asc" | "desc";
