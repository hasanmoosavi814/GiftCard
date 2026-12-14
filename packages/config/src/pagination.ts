export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

/** Clamp a client-supplied `take` into the range the API is willing to serve. */
export function clampTake(take?: number | null): number {
  if (take == null || Number.isNaN(take) || take <= 0) return DEFAULT_PAGE_SIZE;
  return Math.min(Math.trunc(take), MAX_PAGE_SIZE);
}

/** Normalize a client-supplied `skip` into a non-negative integer. */
export function normalizeSkip(skip?: number | null): number {
  if (skip == null || Number.isNaN(skip) || skip <= 0) return 0;
  return Math.trunc(skip);
}
