import { ApiOkResponse, ApiServiceUnavailableResponse } from "@nestjs/swagger";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { HealthDto } from "@health/dto/health-response.dto";
import { DocsTag } from "@docs/enums/docs-tag.enum";
import { Controller, Get, HttpStatus, Res } from "@nestjs/common";
import { PrismaService } from "@database/prisma.service";
import { HealthStatus } from "@health/enums/health-status.enum";
import { SkipThrottle } from "@nestjs/throttler";
import { HealthRoute } from "@health/enums/health-route.enum";
import { Public } from "@auth";

import type { HealthResponse } from "@health/types/health.types";
import type { Response } from "express";

@Public()
@SkipThrottle()
@ApiTags(DocsTag.HEALTH)
@Controller(HealthRoute.ROOT)
export class HealthController {
  constructor(private readonly prismaService: PrismaService) {}

  @ApiOperation({ summary: "Check that PostgreSQL answers", security: [] })
  @ApiOkResponse({ type: HealthDto, description: "ok" })
  @ApiServiceUnavailableResponse({
    type: HealthDto,
    description: "unavailable",
  })
  @Get()
  async check(
    @Res({ passthrough: true }) response: Response,
  ): Promise<HealthResponse> {
    if (await this.prismaService.isHealthy())
      return { status: HealthStatus.OK };

    response.status(HttpStatus.SERVICE_UNAVAILABLE);
    return { status: HealthStatus.UNAVAILABLE };
  }
}
