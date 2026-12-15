import { Injectable, OnModuleInit } from "@nestjs/common";
import { Logger, OnModuleDestroy } from "@nestjs/common";
import { DATABASE_CONNECTION_TIMEOUT_MS } from "@database/utils/database.constants";
import { DatabaseLogMessage } from "@database/enums/database-log-message.enum";
import { describeErrorSafely } from "@common/helpers/error.helper";
import { PrismaClient } from "@generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { NodeEnv } from "@config/enums/node-env.enum";

import type { RoleOwnership } from "@database/types/runtime-role.types";

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      adapter: new PrismaPg({
        connectionString: process.env.DATABASE_URL,
        connectionTimeoutMillis: DATABASE_CONNECTION_TIMEOUT_MS,
      }),
      log: ["warn"],
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
    await this.rejectOwnerConnection();
    this.logger.log(DatabaseLogMessage.CONNECTED);
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }

  private async rejectOwnerConnection(): Promise<void> {
    const [{ isOwner }] = await this.$queryRaw<[RoleOwnership]>`
      SELECT pg_has_role("relowner", 'MEMBER') AS "isOwner"
      FROM (SELECT to_regclass('public."LedgerEntry"') AS "ledger") AS "target"
      LEFT JOIN pg_class ON "oid" = "target"."ledger"`;
    if (!isOwner) return;

    if (process.env.NODE_ENV === String(NodeEnv.PRODUCTION))
      throw new Error(DatabaseLogMessage.OWNER_CONNECTION);
    this.logger.warn(DatabaseLogMessage.OWNER_CONNECTION);
  }

  async isHealthy(): Promise<boolean> {
    try {
      await this.$queryRaw`SELECT 1`;
      return true;
    } catch (error) {
      this.logger.error(
        DatabaseLogMessage.HEALTH_CHECK_FAILED,
        describeErrorSafely(error),
      );
      return false;
    }
  }
}
