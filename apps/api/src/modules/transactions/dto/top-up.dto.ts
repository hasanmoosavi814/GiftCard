import { IsMinorUnits } from "@common/decorators/is-minor-units.decorator";
import { ApiAmountInput } from "@docs/decorators/api-fields.decorator";

export class TopUpDto {
  @ApiAmountInput("Minor units, 1 to 100000 (1000 DEMO) per request.")
  @IsMinorUnits()
  amountMinor: string;
}
