import { Global, Module } from "@nestjs/common";
import { PrismaService } from "./prisma.service";

/**
 * Global so domain modules can inject `PrismaService` without re-importing
 * this module everywhere — the one piece of shared infrastructure in an
 * otherwise strictly module-scoped monolith.
 */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
