import { ApiAmount, ApiCurrency } from "@docs/decorators/api-fields.decorator";
import { ApiEmail, ApiTimestamp } from "@docs/decorators/api-fields.decorator";
import { ApiId, ApiNextCursor } from "@docs/decorators/api-fields.decorator";
import { Role, UserStatus } from "@generated/prisma/enums";
import { ApiProperty } from "@nestjs/swagger";

import type { DirectoryUser } from "@admin/types/admin.types";
import type { Currency } from "@generated/prisma/enums";
import type { Page } from "@common/types/pagination.types";

export class DirectoryWalletDto {
  @ApiId()
  id: string;

  @ApiAmount("Balance in minor units.")
  balanceMinor: string;

  @ApiCurrency()
  currency: Currency;
}

export class DirectoryUserDto implements DirectoryUser {
  @ApiId()
  id: string;

  @ApiEmail()
  email: string;

  @ApiProperty({ enum: Role, enumName: "Role" })
  role: Role;

  @ApiProperty({ enum: UserStatus, enumName: "UserStatus" })
  status: UserStatus;

  @ApiTimestamp()
  createdAt: string;

  @ApiProperty({
    type: DirectoryWalletDto,
    nullable: true,
    description: "null for an administrator.",
  })
  wallet: DirectoryWalletDto | null;
}

export class DirectoryPageDto implements Page<DirectoryUser> {
  @ApiProperty({ type: [DirectoryUserDto] })
  items: DirectoryUserDto[];

  @ApiNextCursor()
  nextCursor: string | null;
}
