import { inject } from "vitest";

import "reflect-metadata";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = inject("databaseUrl");
process.env.DATABASE_URL_UNPOOLED = inject("databaseUrl");
process.env.JWT_SECRET = "test-only-access-secret-never-used-elsewhere";
process.env.JWT_REFRESH_SECRET =
  "test-only-refresh-secret-never-used-elsewhere";
