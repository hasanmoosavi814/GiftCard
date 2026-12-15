export { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from "@giftcard/config";

export const MAX_CURSOR_LENGTH = 200;
export const EARLIEST_FILTER_TIME = Date.UTC(2000, 0, 1);
export const PAGE_SIZE_PATTERN = /^[1-9]\d{0,2}$/;

export const NEWEST_FIRST = [
  { createdAt: "desc" as const },
  { id: "desc" as const },
];
