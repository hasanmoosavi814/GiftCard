import { describe, expect, it } from "vitest";

import { validateEnv } from "@config/helpers/validate-env.helper";

const VALID_ENV = {
  DATABASE_URL: "postgresql://user:pass@localhost:5432/db",
  JWT_SECRET: "a".repeat(32),
  JWT_REFRESH_SECRET: "b".repeat(32),
};

describe("environment validation", () => {
  it("accepts exact origins", () => {
    const CORS_ORIGINS = "https://a.example, http://localhost:3000";
    expect(validateEnv({ ...VALID_ENV, CORS_ORIGINS })).toMatchObject({
      CORS_ORIGINS,
      TRUST_PROXY: "",
    });
  });

  it.each([
    "*",
    "",
    "null",
    "https://a.example/",
    "ftp://a.example",
    "a.example",
  ])("rejects the CORS origin %j", (CORS_ORIGINS) => {
    expect(() => validateEnv({ ...VALID_ENV, CORS_ORIGINS })).toThrow(
      "CORS_ORIGINS",
    );
  });

  it.each(["*", "http://localhost:4000/docs", "localhost"])(
    "rejects the docs origin %j",
    (API_DOCS_ORIGIN) => {
      expect(() => validateEnv({ ...VALID_ENV, API_DOCS_ORIGIN })).toThrow(
        "API_DOCS_ORIGIN",
      );
    },
  );

  it("keeps the documentation off by default", () => {
    expect(validateEnv(VALID_ENV).API_DOCS_ORIGIN).toBe("");
  });

  it("rejects one secret shared by both token types", () => {
    expect(() =>
      validateEnv({ ...VALID_ENV, JWT_REFRESH_SECRET: VALID_ENV.JWT_SECRET }),
    ).toThrow("must differ");
  });
});
