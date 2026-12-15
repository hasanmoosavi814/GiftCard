import { ApiPropertyOptional } from "@nestjs/swagger";
import { userStatusSchema } from "@admin/schemas/admin.schema";
import { PageQueryDto } from "@common/dto/page-query.dto";
import { UserStatus } from "@generated/prisma/enums";
import { IsFilter } from "@common/decorators/is-filter.decorator";

export class UserQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ enum: UserStatus, enumName: "UserStatus" })
  @IsFilter(userStatusSchema)
  status?: UserStatus;
}
