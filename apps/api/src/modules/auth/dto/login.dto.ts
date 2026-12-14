import { SatisfiesSchema } from "@common/decorators/satisfies-schema.decorator";
import { loginSchema } from "@giftcard/validation";

export class LoginDto {
  @SatisfiesSchema(loginSchema.shape.email)
  email: string;

  @SatisfiesSchema(loginSchema.shape.password)
  password: string;
}
