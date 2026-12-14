import { SatisfiesSchema } from "@common/decorators/satisfies-schema.decorator";
import { IsMinorUnits } from "@common/decorators/is-minor-units.decorator";
import { emailSchema } from "@giftcard/validation";

export class TransferDto {
  @SatisfiesSchema(emailSchema)
  recipientEmail: string;

  @IsMinorUnits()
  amountMinor: string;
}
