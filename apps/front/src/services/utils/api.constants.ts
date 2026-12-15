import { DEFAULT_API_URL } from "@giftcard/config";
import { MoneyOperation } from "@services/enums/money-operation.enum";
import { WalletEndpoint } from "@services/enums/wallet-endpoint.enum";

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? `${DEFAULT_API_URL}/api/v1`;

export const CSRF_HEADER = "X-CSRF-Token";
export const IDEMPOTENCY_HEADER = "Idempotency-Key";
export const REPLAYED_HEADER = "Idempotency-Replayed";
export const REFRESH_LOCK = "giftcard-session-refresh";
export const SESSION_CHANNEL = "giftcard-session";
export const PENDING_MONEY_PREFIX = "giftcard-pending:";

export const MONEY_ENDPOINTS: Record<MoneyOperation, WalletEndpoint> = {
  [MoneyOperation.TOP_UP]: WalletEndpoint.TOP_UPS,
  [MoneyOperation.TRANSFER]: WalletEndpoint.TRANSFERS,
};

export const UNCERTAIN_STATUSES = new Set([401, 408, 429]);
export const FIRST_SERVER_ERROR = 500;
export const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const MINOR_UNITS_PATTERN = /^[1-9][0-9]{0,12}$/;
