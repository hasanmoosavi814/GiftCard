import { MAX_MINOR_UNITS } from "@common/utils/money.constants";
import { MINOR_UNITS_PATTERN } from "@common/utils/money.constants";

export const parseMinorUnits = (amount: string): bigint | null => {
  if (!MINOR_UNITS_PATTERN.test(amount)) return null;

  const minorUnits = BigInt(amount);
  return minorUnits <= MAX_MINOR_UNITS ? minorUnits : null;
};

export const serializeMinorUnits = (minorUnits: bigint): string =>
  minorUnits.toString();
