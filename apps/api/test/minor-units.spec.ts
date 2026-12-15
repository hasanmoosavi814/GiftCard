import { describe, expect, it } from "vitest";

import {
  parseMinorUnits,
  serializeMinorUnits,
} from "@common/helpers/minor-units.helper";
import { MAX_MINOR_UNITS } from "@common/utils/money.constants";

describe("minor units", () => {
  it("round-trips the smallest and largest amounts as strings", () => {
    for (const amount of ["1", "1250", "999999999999", "1000000000000"]) {
      const minorUnits = parseMinorUnits(amount);
      expect(minorUnits).toBe(BigInt(amount));
      expect(serializeMinorUnits(minorUnits!)).toBe(amount);
    }
    expect(serializeMinorUnits(MAX_MINOR_UNITS)).toBe("1000000000000");
  });

  it.each([
    "",
    "0",
    "-1",
    "+1",
    "01",
    "12.50",
    "1e3",
    "0x10",
    " 1",
    "1\n",
    "١٢",
    "1000000000001",
    "10000000000000",
  ])("rejects %j", (amount) => {
    expect(parseMinorUnits(amount)).toBeNull();
  });
});
