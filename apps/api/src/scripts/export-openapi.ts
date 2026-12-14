import "@/scripts/placeholder-env";

import { buildOpenApiDocument } from "@docs/helpers/openapi.helper";
import { writeFileSync } from "node:fs";
import { configureApp } from "@/configure-app";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "@/modules/app.module";
import { resolve } from "node:path";

import type { NestExpressApplication } from "@nestjs/platform-express";

const OUTPUT_FILE = resolve(
  __dirname,
  "../../../../packages/api-client/openapi.json",
);

const exportOpenApi = async (): Promise<void> => {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
    logger: ["error"],
  });
  configureApp(app);
  const document = JSON.stringify(buildOpenApiDocument(app), null, 2);
  writeFileSync(OUTPUT_FILE, `${document}\n`);
};

void exportOpenApi();
