import { DEFAULT_API_URL } from "@giftcard/config";

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? `${DEFAULT_API_URL}/api/v1`;

export const CSRF_HEADER = "X-CSRF-Token";
export const REFRESH_LOCK = "giftcard-session-refresh";
export const SESSION_CHANNEL = "giftcard-session";
