import type { INestApplication } from "@nestjs/common";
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
    const query = vi
      .spyOn(app.get(PrismaService), "$queryRaw")
      .mockRejectedValue(new Error("connect ECONNREFUSED db.internal:5432"));

    const response = await fetch(healthUrl);
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ status: "unavailable" });
    query.mockRestore();
  });
});
