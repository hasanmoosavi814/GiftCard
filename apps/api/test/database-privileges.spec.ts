import { randomUUID } from "node:crypto";

import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";

import { ProvisionResult } from "@database/enums/provision-result.enum";
import { provisionRuntimeRole } from "@database/helpers/runtime-role.helper";
import type { PrismaClient } from "@generated/prisma/client";

import { createWallet, postTopUp } from "./fixtures";
import { createClient, createOwnerClient } from "./owner-client";
import { startTestApp } from "./test-app";

const PROTECTED_TABLES = [
  "FinancialTransaction",
  "LedgerEntry",
  "AuditEvent",
  "IdempotencyRecord",
];
const ALL_TABLES = [...PROTECTED_TABLES, "User", "Wallet", "Session"];

describe("runtime database role", () => {
  let owner: PrismaClient;
  let runtime: PrismaClient;

  beforeAll(() => {
    owner = createOwnerClient();
    runtime = createClient(inject("runtimeUrl"));
  });

  afterAll(async () => {
    await runtime.$disconnect();
    await owner.$disconnect();
  });

  const expectDenied = (statement: string) =>
    expect(runtime.$executeRawUnsafe(statement), statement).rejects.toThrow(
      /permission denied|must be owner/,
    );

  it("has no administrative attributes or memberships", async () => {
    const [role] = await runtime.$queryRaw<[Record<string, unknown>]>`
      SELECT "rolsuper", "rolcreaterole", "rolcreatedb", "rolreplication",
        "rolbypassrls",
        (SELECT count(*)::int FROM pg_auth_members WHERE "member" = "oid") AS "memberships",
        (SELECT count(*)::int FROM pg_class WHERE "relowner" = pg_roles."oid") AS "owned"
      FROM pg_roles WHERE "rolname" = current_user`;
    expect(role).toEqual({
      rolsuper: false,
      rolcreaterole: false,
      rolcreatedb: false,
      rolreplication: false,
      rolbypassrls: false,
      memberships: 0,
      owned: 0,
    });
  });

  it("cannot switch off, replace or bypass the integrity rules", async () => {
    for (const table of PROTECTED_TABLES) {
      await expectDenied(`ALTER TABLE "${table}" DISABLE TRIGGER ALL`);
      await expectDenied(`DROP TABLE "${table}" CASCADE`);
    }
    for (const statement of [
      `DROP TRIGGER "LedgerEntry_append_only" ON "LedgerEntry"`,
      `ALTER TABLE "Wallet" DROP CONSTRAINT "Wallet_balance_range_check"`,
      `CREATE OR REPLACE FUNCTION "reject_financial_record_change"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NULL; END; $$`,
      `DROP FUNCTION "require_balanced_transaction"() CASCADE`,
      `SET session_replication_role = replica`,
      `CREATE TABLE "Extra" ("id" int)`,
      `CREATE ROLE "another_role"`,
      `SELECT * FROM "_prisma_migrations"`,
    ])
      await expectDenied(statement);
  });

  it("cannot delete records or rewrite protected columns", async () => {
    for (const table of ALL_TABLES) {
      await expectDenied(`DELETE FROM "${table}"`);
      await expectDenied(`TRUNCATE "${table}" CASCADE`);
    }
    for (const statement of [
      `UPDATE "FinancialTransaction" SET "amount" = 1`,
      `UPDATE "LedgerEntry" SET "amount" = 1`,
      `UPDATE "AuditEvent" SET "outcome" = 'SUCCESS'`,
      `UPDATE "IdempotencyRecord" SET "requestHash" = repeat('a', 64)`,
      `UPDATE "User" SET "role" = 'ADMIN'`,
      `UPDATE "User" SET "passwordHash" = 'x'`,
      `UPDATE "User" SET "status" = 'ACTIVE'`,
      `UPDATE "Wallet" SET "userId" = gen_random_uuid()`,
      `UPDATE "Session" SET "expiresAt" = now() + interval '1 year'`,
    ])
      await expectDenied(statement);
  });

  it("cannot fool the balance check with a shadowing temporary table", async () => {
    const { walletId } = await createWallet(owner);
    const id = randomUUID();
    const attempt = runtime.$transaction(async (transaction) => {
      await transaction.$executeRawUnsafe(
        `CREATE TEMP TABLE "LedgerEntry" ON COMMIT DROP AS SELECT * FROM public."LedgerEntry" WITH NO DATA`,
      );
      await transaction.$executeRawUnsafe(
        `INSERT INTO pg_temp."LedgerEntry" ("id", "transactionId", "walletId", "systemAccount", "amount") VALUES
          (gen_random_uuid(), '${id}', '${walletId}', NULL, 5),
          (gen_random_uuid(), '${id}', NULL, 'DEMO_ISSUANCE', -5)`,
      );
      await transaction.$executeRawUnsafe(
        `INSERT INTO public."FinancialTransaction" ("id", "type", "destinationWalletId", "amount") VALUES ('${id}', 'TOP_UP', '${walletId}', 5)`,
      );
    });

    await expect(attempt).rejects.toThrow(
      "does not have two balanced ledger entries",
    );
    expect(
      await owner.financialTransaction.findUnique({ where: { id } }),
    ).toBeNull();
  });

  it("can still post balanced transactions", async () => {
    const { walletId } = await createWallet(owner);
    await expect(postTopUp(runtime, walletId, 5n)).resolves.toHaveProperty(
      "id",
    );
  });

  describe("provisioning", () => {
    const readPrivileges = () =>
      owner.$queryRaw<Array<{ privilege: string }>>`
        SELECT "table_name" || ' ' || "privilege_type" AS "privilege"
        FROM information_schema.role_table_grants
        WHERE "grantee" = ${new URL(inject("runtimeUrl")).username}
        ORDER BY 1`;

    it("removes privileges that were added by hand", async () => {
      const role = new URL(inject("runtimeUrl")).username;
      const before = await readPrivileges();
      expect(before).toHaveLength(ALL_TABLES.length * 2);

      await owner.$executeRawUnsafe(
        `GRANT DELETE, UPDATE ON "LedgerEntry", "User" TO "${role}"`,
      );
      expect(await readPrivileges()).not.toEqual(before);

      expect(
        await provisionRuntimeRole(inject("databaseUrl"), inject("runtimeUrl")),
      ).toBe(ProvisionResult.PROVISIONED);
      expect(await readPrivileges()).toEqual(before);
      await expectDenied(`UPDATE "User" SET "role" = 'ADMIN'`);
    });

    it("refuses the owner and unusable credentials", async () => {
      const ownerUrl = inject("databaseUrl");
      const withUser = (username: string, password: string) => {
        const url = new URL(ownerUrl);
        url.username = username;
        url.password = password;
        return url.href;
      };

      expect(await provisionRuntimeRole(ownerUrl, ownerUrl)).toBe(
        ProvisionResult.OWNER_ROLE,
      );
      for (const runtimeUrl of [
        undefined,
        "not-a-url",
        withUser("some_role", ""),
        withUser('x"; DROP TABLE "User"; --', "secret"),
      ])
        expect(await provisionRuntimeRole(ownerUrl, runtimeUrl)).toBe(
          ProvisionResult.INVALID_URLS,
        );
      expect(await provisionRuntimeRole(undefined, inject("runtimeUrl"))).toBe(
        ProvisionResult.INVALID_URLS,
      );
    });
  });

  it("stops a production API that connects as the owner", async () => {
    const { DATABASE_URL, NODE_ENV } = process.env;
    process.env.DATABASE_URL = inject("databaseUrl");
    process.env.NODE_ENV = "production";
    try {
      await expect(startTestApp()).rejects.toThrow(
        "connected as the database owner",
      );
    } finally {
      process.env.DATABASE_URL = DATABASE_URL;
      process.env.NODE_ENV = NODE_ENV;
    }
  });
});
