import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge conditional class names, resolving conflicting Tailwind utilities.
 *
 * Shared so that every workspace resolves Tailwind conflicts identically —
 * `apps/front/src/lib/utils.ts` re-exports this.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
