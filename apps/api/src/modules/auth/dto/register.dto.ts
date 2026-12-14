import { SatisfiesSchema } from "@common/decorators/satisfies-schema.decorator";
import { registerSchema } from "@giftcard/validation";

export class RegisterDto {
  @SatisfiesSchema(registerSchema.shape.email)
  email: string;

  @SatisfiesSchema(registerSchema.shape.password)
  password: string;
}
