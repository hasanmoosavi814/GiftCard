import { SatisfiesSchema } from "@common/decorators/satisfies-schema.decorator";
import { loginSchema } from "@giftcard/validation";
import { ApiProperty } from "@nestjs/swagger";
import { ApiEmail } from "@docs/decorators/api-fields.decorator";

export class LoginDto {
  @ApiEmail()
  @SatisfiesSchema(loginSchema.shape.email)
  email: string;

  @ApiProperty({ minLength: 1, maxLength: 128, example: "example-pass-1" })
  @SatisfiesSchema(loginSchema.shape.password)
  password: string;
}
