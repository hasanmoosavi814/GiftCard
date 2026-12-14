export const MAX_MINOR_UNITS = 1_000_000_000_000n;

const MINOR_UNITS_PATTERN = /^[1-9]\d{0,12}$/;

export const parseMinorUnits = (amount: string): bigint | null => {
  if (!MINOR_UNITS_PATTERN.test(amount)) return null;

  const minorUnits = BigInt(amount);
  return minorUnits <= MAX_MINOR_UNITS ? minorUnits : null;
};

export const serializeMinorUnits = (minorUnits: bigint): string =>
  minorUnits.toString();
