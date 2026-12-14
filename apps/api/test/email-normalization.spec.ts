import { emailSchema } from "@giftcard/validation";
import { describe, expect, it } from "vitest";

describe("email normalization", () => {
  it("trims and lowercases before validation", () => {
    expect(emailSchema.parse("  User@Example.TEST ")).toBe("user@example.test");
  });

  it("rejects an address longer than the database column", () => {
    const tooLong = `${"a".repeat(250)}@b.co`;
    expect(emailSchema.safeParse(tooLong).success).toBe(false);
  });
});
