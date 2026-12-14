import { HealthStatus } from "@health/enums/health-status.enum";
import { ApiProperty } from "@nestjs/swagger";

import type { HealthResponse } from "@health/types/health.types";

export class HealthDto implements HealthResponse {
  @ApiProperty({ enum: HealthStatus, enumName: "HealthStatus" })
  status: HealthStatus;
}
