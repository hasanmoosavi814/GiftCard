import { SatisfiesSchema } from "@common/decorators/satisfies-schema.decorator";
import { registerSchema } from "@giftcard/validation";
import { ApiProperty } from "@nestjs/swagger";
import { ApiEmail } from "@docs/decorators/api-fields.decorator";

export class RegisterDto {
  @ApiEmail("Trimmed and lowercased before use.")
  @SatisfiesSchema(registerSchema.shape.email)
  email: string;

  @ApiProperty({
    minLength: 8,
    maxLength: 128,
    example: "example-pass-1",
    description: "Must contain a digit.",
  })
  @SatisfiesSchema(registerSchema.shape.password)
  password: string;
}
