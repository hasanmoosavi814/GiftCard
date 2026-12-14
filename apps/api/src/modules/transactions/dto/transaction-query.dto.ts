import { transactionTypeSchema } from "@transactions/schemas/history.schema";
import { PageQueryDto } from "@common/dto/page-query.dto";
import { IsFilter } from "@common/decorators/is-filter.decorator";

import type { MoneyOperation } from "@generated/prisma/enums";

export class TransactionQueryDto extends PageQueryDto {
  @IsFilter(transactionTypeSchema)
  type?: MoneyOperation;
}
