import { timestampSchema } from "@common/schemas/pagination.schema";
import { pageSizeSchema } from "@common/schemas/pagination.schema";
import { cursorSchema } from "@common/schemas/pagination.schema";
import { IsFilter } from "@common/decorators/is-filter.decorator";

export class PageQueryDto {
  @IsFilter(cursorSchema)
  cursor?: string;

  @IsFilter(pageSizeSchema)
  limit?: string;

  @IsFilter(timestampSchema)
  from?: string;

  @IsFilter(timestampSchema)
  to?: string;
}
