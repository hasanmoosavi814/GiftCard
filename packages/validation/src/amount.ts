import { z } from "zod";
import { ValidationMessage } from "./messages";
import { emailSchema } from "./auth";

const MAX_MINOR_DIGITS = 13;
const MINOR_DIGITS = 2;
const DECIMAL_AMOUNT = /^\d+(\.\d{1,2})?$/;
const ARABIC_DIGITS = /[٠-٩]/g;
const PERSIAN_DIGITS = /[۰-۹]/g;
const ARABIC_DECIMAL_SEPARATOR = "٫";
const LEADING_ZEROS = /^0+(?=\d)/;

const toLatinDigits = (value: string): string =>
  value
    .replace(ARABIC_DIGITS, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(PERSIAN_DIGITS, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(ARABIC_DECIMAL_SEPARATOR, ".");

export const toMinorUnits = (amount: string): string => {
  const [whole = "", fraction = ""] = amount.split(".");
  return `${whole}${fraction.padEnd(MINOR_DIGITS, "0")}`.replace(
    LEADING_ZEROS,
    "",
  );
};

export const toDecimalAmount = (minorUnits: string): `${number}` => {
  const digits = minorUnits.padStart(MINOR_DIGITS + 1, "0");
  const whole = digits.slice(0, -MINOR_DIGITS);
  return `${whole.replace(LEADING_ZEROS, "")}.${digits.slice(-MINOR_DIGITS)}` as `${number}`;
};

export const demoAmountSchema = z
  .string()
  .trim()
  .min(1, ValidationMessage.AMOUNT_REQUIRED)
  .transform(toLatinDigits)
  .pipe(z.string().regex(DECIMAL_AMOUNT, ValidationMessage.AMOUNT_INVALID))
  .transform(toMinorUnits)
  .refine((minor) => minor !== "0", ValidationMessage.AMOUNT_TOO_SMALL)
  .refine(
    (minor) => minor.length <= MAX_MINOR_DIGITS,
    ValidationMessage.AMOUNT_TOO_LARGE,
  );

export const topUpFormSchema = z.object({ amount: demoAmountSchema });

export const transferFormSchema = z.object({
  recipientEmail: emailSchema,
  amount: demoAmountSchema,
});

export type TopUpFormInput = z.input<typeof topUpFormSchema>;
export type TopUpFormValues = z.output<typeof topUpFormSchema>;
export type TransferFormInput = z.input<typeof transferFormSchema>;
export type TransferFormValues = z.output<typeof transferFormSchema>;
