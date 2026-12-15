import type { INestApplication } from "@nestjs/common";
import { Logger } from "@nestjs/common";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { PrismaService } from "@database/prisma.service";

import { startTestApp } from "./test-app";

describe("GET /health", () => {
  let app: INestApplication;
  let healthUrl: string;

  beforeAll(async () => {
    const testApp = await startTestApp();
    app = testApp.app;
    healthUrl = `${testApp.url}/health`;
  });

  afterAll(() => app.close());

  it("returns 200 while PostgreSQL answers", async () => {
    const response = await fetch(healthUrl);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
  });

  it("returns 503 without connection details when PostgreSQL fails", async () => {
    const secret = "health-test-password-must-not-be-logged";
    const logs = vi
      .spyOn(Logger.prototype, "error")
      .mockImplementation(() => {});
    const query = vi
      .spyOn(app.get(PrismaService), "$queryRaw")
      .mockRejectedValue(new Error("database credentials: " + secret));

    try {
      const response = await fetch(healthUrl);
      expect(response.status).toBe(503);
      expect(await response.json()).toEqual({ status: "unavailable" });
      expect(logs).toHaveBeenCalled();
      const captured = JSON.stringify(
        logs.mock.calls,
        (_key, value: unknown) =>
          value instanceof Error ? value.message : value,
      );
      expect(captured).not.toContain(secret);
    } finally {
      query.mockRestore();
      logs.mockRestore();
    }
  });
});
