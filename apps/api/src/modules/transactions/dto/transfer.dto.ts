import { SatisfiesSchema } from "@common/decorators/satisfies-schema.decorator";
import {
  ApiAmountInput,
  ApiEmail,
} from "@docs/decorators/api-fields.decorator";
import { IsMinorUnits } from "@common/decorators/is-minor-units.decorator";
import { emailSchema } from "@giftcard/validation";

export class TransferDto {
  @ApiEmail("Email of another active user.")
  @SatisfiesSchema(emailSchema)
  recipientEmail: string;

  @ApiAmountInput("Minor units, at least 1.")
  @IsMinorUnits()
  amountMinor: string;
}
