import { transactionTypeSchema } from "@transactions/schemas/history.schema";
import { ApiPropertyOptional } from "@nestjs/swagger";
import { MoneyOperation } from "@generated/prisma/enums";
import { PageQueryDto } from "@common/dto/page-query.dto";
import { IsFilter } from "@common/decorators/is-filter.decorator";

export class TransactionQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ enum: MoneyOperation, enumName: "MoneyOperation" })
  @IsFilter(transactionTypeSchema)
  type?: MoneyOperation;
}
