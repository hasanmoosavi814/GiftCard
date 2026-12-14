import { NodeEnv } from "@config/enums/node-env.enum";

process.env.NODE_ENV = NodeEnv.TEST;
process.env.DATABASE_URL = "postgresql://unused:unused@127.0.0.1:1/unused";
process.env.JWT_SECRET = "placeholder-access-secret-for-codegen-only";
process.env.JWT_REFRESH_SECRET = "placeholder-refresh-secret-for-codegen-only";
process.env.API_DOCS_ORIGIN = "";
process.env.CORS_ORIGINS = "http://localhost:3000";
