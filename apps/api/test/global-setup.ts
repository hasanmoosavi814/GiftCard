import { randomUUID } from "node:crypto";

import { PrismaPg } from "@prisma/adapter-pg";
import type { TestProject } from "vitest/node";

import { ProvisionResult } from "@database/enums/provision-result.enum";
import { provisionRuntimeRole } from "@database/helpers/runtime-role.helper";
import { PrismaClient } from "@generated/prisma/client";

import { runPrismaCli } from "./prisma-cli";

const COMPOSE_DATABASE_URL =
  "postgresql://giftcard:giftcard@localhost:5433/giftcard?schema=public";
const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];

declare module "vitest" {
  export interface ProvidedContext {
    databaseUrl: string;
    runtimeUrl: string;
  }
}

const runOnServer = async (serverUrl: string, statement: string) => {
  const client = new PrismaClient({
    adapter: new PrismaPg({ connectionString: serverUrl }),
  });
  try {
    await client.$executeRawUnsafe(statement);
  } finally {
    await client.$disconnect();
  }
};

export default async function setup(project: TestProject) {
  const serverUrl = process.env.TEST_DATABASE_URL ?? COMPOSE_DATABASE_URL;
  const databaseUrl = new URL(serverUrl);
  if (!LOCAL_HOSTS.includes(databaseUrl.hostname))
    throw new Error("TEST_DATABASE_URL must point to a local PostgreSQL host.");

  const databaseName = `giftcard_test_${randomUUID().replaceAll("-", "")}`;
  databaseUrl.pathname = `/${databaseName}`;

  const runtimeUrl = new URL(databaseUrl);
  runtimeUrl.username = `${databaseName}_app`;
  runtimeUrl.password = randomUUID();

  const dropDatabase = async () => {
    await runOnServer(
      serverUrl,
      `DROP DATABASE "${databaseName}" WITH (FORCE)`,
    );
    await runOnServer(
      serverUrl,
      `DROP ROLE IF EXISTS "${runtimeUrl.username}"`,
    );
  };

  await runOnServer(serverUrl, `CREATE DATABASE "${databaseName}"`);

  const migration = runPrismaCli(databaseUrl.href, ["migrate", "deploy"]);
  if (migration.status !== 0) {
    await dropDatabase();
    throw new Error(`Migration failed:\n${migration.output}`);
  }

  const provisioned = await provisionRuntimeRole(
    databaseUrl.href,
    runtimeUrl.href,
  );
  if (provisioned !== ProvisionResult.PROVISIONED) {
    await dropDatabase();
    throw new Error(provisioned);
  }

  project.provide("databaseUrl", databaseUrl.href);
  project.provide("runtimeUrl", runtimeUrl.href);
  return dropDatabase;
}
