export type PagePosition = { createdAt: Date; id: string };

export type Page<TItem> = { items: TItem[]; nextCursor: string | null };

export type PageSelection = {
  limit: number;
  createdAt: { gte?: Date; lt?: Date };
  after: PositionFilter;
};

export type PositionFilter = {
  createdAt?: { lte: Date };
  OR?: Array<{ createdAt: Date | { lt: Date }; id?: { lt: string } }>;
};
