import { ApiPropertyOptional } from "@nestjs/swagger";
import { timestampSchema } from "@common/schemas/pagination.schema";
import { pageSizeSchema } from "@common/schemas/pagination.schema";
import { ApiTimeFilter } from "@docs/decorators/api-fields.decorator";
import { cursorSchema } from "@common/schemas/pagination.schema";
import { ApiPageSize } from "@docs/decorators/api-fields.decorator";
import { IsFilter } from "@common/decorators/is-filter.decorator";

export class PageQueryDto {
  @ApiPropertyOptional({ description: "nextCursor of the previous page." })
  @IsFilter(cursorSchema)
  cursor?: string;

  @ApiPageSize()
  @IsFilter(pageSizeSchema)
  limit?: string;

  @ApiTimeFilter("Created at or after this time.")
  @IsFilter(timestampSchema)
  from?: string;

  @ApiTimeFilter("Created before this time.")
  @IsFilter(timestampSchema)
  to?: string;
}
