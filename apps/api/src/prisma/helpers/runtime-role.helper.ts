import { RUNTIME_ROLE_PATTERN } from "@database/utils/runtime-role.constants";
import { ProvisionResult } from "@database/enums/provision-result.enum";
import { RUNTIME_GRANTS } from "@database/utils/runtime-role.constants";
import { PrismaClient } from "@generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

import type { RuntimeCredentials } from "@database/types/runtime-role.types";
import type { RoleOwnership } from "@database/types/runtime-role.types";
import type { Prisma } from "@generated/prisma/client";

const readCredentials = (
  runtimeUrl: string | undefined,
): RuntimeCredentials | null => {
  if (!runtimeUrl || !URL.canParse(runtimeUrl)) return null;

  const { username, password } = new URL(runtimeUrl);
  const role = decodeURIComponent(username);
  return RUNTIME_ROLE_PATTERN.test(role) && password
    ? { role, password: decodeURIComponent(password) }
    : null;
};

const isOwnerRole = async (
  transaction: Prisma.TransactionClient,
  role: string,
): Promise<boolean> => {
  const [existing] = await transaction.$queryRaw<RoleOwnership[]>`
    SELECT "rolsuper" OR pg_has_role(
      "rolname",
      (SELECT "relowner" FROM pg_class WHERE "oid" = 'public."LedgerEntry"'::regclass),
      'MEMBER'
    ) AS "isOwner"
    FROM pg_roles
    WHERE "rolname" = ${role}`;
  return existing?.isOwner ?? false;
};

const setPassword = async (
  transaction: Prisma.TransactionClient,
  { role, password }: RuntimeCredentials,
): Promise<void> => {
  const [{ statement }] = await transaction.$queryRaw<[{ statement: string }]>`
    SELECT format(
      CASE
        WHEN EXISTS (SELECT FROM pg_roles WHERE "rolname" = ${role})
        THEN 'ALTER ROLE %I WITH LOGIN PASSWORD %L'
        ELSE 'CREATE ROLE %I WITH LOGIN PASSWORD %L'
      END,
      ${role}::text,
      ${password}::text
    ) AS "statement"`;
  await transaction.$executeRawUnsafe(statement);
};

const replaceGrants = async (
  transaction: Prisma.TransactionClient,
  role: string,
): Promise<void> => {
  const statements = [
    `REVOKE ALL ON ALL TABLES IN SCHEMA public FROM "${role}"`,
    `REVOKE ALL ON SCHEMA public FROM "${role}"`,
    `GRANT USAGE ON SCHEMA public TO "${role}"`,
    ...RUNTIME_GRANTS.map((grant) => `GRANT ${grant} TO "${role}"`),
  ];
  for (const statement of statements)
    await transaction.$executeRawUnsafe(statement);
};

export const provisionRuntimeRole = async (
  ownerUrl: string | undefined,
  runtimeUrl: string | undefined,
): Promise<ProvisionResult> => {
  const credentials = readCredentials(runtimeUrl);
  if (!ownerUrl || !credentials) return ProvisionResult.INVALID_URLS;

  const owner = new PrismaClient({
    adapter: new PrismaPg({ connectionString: ownerUrl }),
  });
  try {
    return await owner.$transaction(async (transaction) => {
      if (await isOwnerRole(transaction, credentials.role))
        return ProvisionResult.OWNER_ROLE;

      await setPassword(transaction, credentials);
      await replaceGrants(transaction, credentials.role);
      return ProvisionResult.PROVISIONED;
    });
  } catch {
    return ProvisionResult.FAILED;
  } finally {
    await owner.$disconnect();
  }
};
