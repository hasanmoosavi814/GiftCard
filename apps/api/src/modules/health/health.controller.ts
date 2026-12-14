import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";

@Controller("health")
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check(): Promise<{ status: "ok" }> {
    if (!(await this.prisma.isHealthy()))
      throw new ServiceUnavailableException({ status: "unavailable" });

    return { status: "ok" };
  }
}
