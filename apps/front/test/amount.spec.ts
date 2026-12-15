import { describe, expect, it } from "vitest";

import { demoAmountSchema, toDecimalAmount } from "@giftcard/validation";
import { ValidationMessage } from "@giftcard/validation";

const parse = (input: string) => {
  const result = demoAmountSchema.safeParse(input);
  return result.success ? result.data : result.error.issues[0]?.message;
};

describe("DEMO amounts", () => {
  it.each([
    ["100", "10000"],
    ["100.00", "10000"],
    ["80.5", "8050"],
    ["0.01", "1"],
    [" 007.10 ", "710"],
    ["99999999999.99", "9999999999999"],
    ["١٠٠٫٥", "10050"],
    ["۲۵", "2500"],
  ])("turns %s into %s minor units", (input, minor) => {
    expect(parse(input)).toBe(minor);
  });

  it.each([
    ["", ValidationMessage.AMOUNT_REQUIRED],
    ["1.234", ValidationMessage.AMOUNT_INVALID],
    ["1,5", ValidationMessage.AMOUNT_INVALID],
    ["-5", ValidationMessage.AMOUNT_INVALID],
    ["1e3", ValidationMessage.AMOUNT_INVALID],
    [".5", ValidationMessage.AMOUNT_INVALID],
    ["0.00", ValidationMessage.AMOUNT_TOO_SMALL],
    ["100000000000", ValidationMessage.AMOUNT_TOO_LARGE],
  ])("rejects %j", (input, message) => {
    expect(parse(input)).toBe(message);
  });

  it.each([
    ["1", "0.01"],
    ["10050", "100.50"],
    ["9999999999999", "99999999999.99"],
  ])("shows %s minor units as %s", (minor, decimal) => {
    expect(toDecimalAmount(minor)).toBe(decimal);
  });
});
