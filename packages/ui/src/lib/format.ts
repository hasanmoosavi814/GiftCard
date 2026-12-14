/** Locale-aware thousands separator, used by tables and totals. */
export const formatNumber = (value: number) => value.toLocaleString();

/** Coerce a possibly-string numeric field to a number, defaulting to 0. */
export const toNumber = (value: number | string): number => {
  if (typeof value === "number") return value;
  const parsed = Number(value);
  return isNaN(parsed) ? 0 : parsed;
};

/** Render a minor-unit-free money amount with its ISO currency code. */
export const formatMoney = (value: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);
