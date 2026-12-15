export const MAX_TOP_UP_MINOR_UNITS = 100_000n;
export const MAX_DAILY_TOP_UP_MINOR_UNITS = 500_000n;

export const MONEY_RATE_LIMIT = { default: { limit: 30 } };

export const MONEY_LOCK_TIMEOUT = "3000ms";
export const MAX_MONEY_ATTEMPTS = 3;
export const RETRY_BASE_DELAY_MS = 50;
export const MONEY_TRANSACTION_OPTIONS = { maxWait: 5_000, timeout: 10_000 };
