import { userStatusSchema } from "@admin/schemas/admin.schema";
import { PageQueryDto } from "@common/dto/page-query.dto";
import { IsFilter } from "@common/decorators/is-filter.decorator";

import type { UserStatus } from "@generated/prisma/enums";

export class UserQueryDto extends PageQueryDto {
  @IsFilter(userStatusSchema)
  status?: UserStatus;
}
