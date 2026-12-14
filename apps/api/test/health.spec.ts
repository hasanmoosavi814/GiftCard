import type { INestApplication } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { AppModule } from "@/modules/app.module";
import { PrismaService } from "@/prisma/prisma.service";

describe("GET /health", () => {
  let app: INestApplication;
  let healthUrl: string;

  beforeAll(async () => {
    app = await NestFactory.create(AppModule, { logger: false });
    await app.listen(0, "127.0.0.1");
    healthUrl = `${await app.getUrl()}/health`;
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
