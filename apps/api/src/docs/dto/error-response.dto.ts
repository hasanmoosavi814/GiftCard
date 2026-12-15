import { ApiProperty } from "@nestjs/swagger";
import { ErrorCode } from "@common/enums/error-code.enum";

export class ErrorResponseDto {
  @ApiProperty({
    enum: ErrorCode,
    enumName: "ErrorCode",
    description: "Stable code to act on.",
  })
  code: ErrorCode;

  @ApiProperty({ description: "Safe English text without internal details." })
  message: string;

  @ApiProperty({
    description: "Also sent as X-Request-Id and written to the server log.",
    example: "5f0c1c1e-8f0b-4a53-9d3e-0a8f0e6a2b11",
  })
  requestId: string;
}
