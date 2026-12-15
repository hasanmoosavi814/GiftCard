import { ApiEmail, ApiId } from "@docs/decorators/api-fields.decorator";
import { ApiProperty } from "@nestjs/swagger";
import { Role } from "@generated/prisma/enums";

import type { CsrfTokenResponse } from "@auth/types/auth.types";
import type { AuthenticatedUser } from "@giftcard/types";

export class CsrfTokenDto implements CsrfTokenResponse {
  @ApiProperty({ description: "Send it as X-CSRF-Token on POST requests." })
  csrfToken: string;
}

export class CurrentUserDto implements AuthenticatedUser {
  @ApiId()
  id: string;

  @ApiEmail()
  email: string;

  @ApiProperty({ enum: Role, enumName: "Role" })
  role: Role;
}
