import { IsMinorUnits } from "@common/decorators/is-minor-units.decorator";

export class TopUpDto {
  @IsMinorUnits()
  amountMinor: string;
}
