import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Currency, MoneyOperation } from "@generated/prisma/enums";
import { DEFAULT_PAGE_SIZE } from "@common/utils/pagination.constants";
import { EXAMPLE_AMOUNT } from "@docs/utils/docs.constants";
import { EXAMPLE_EMAIL } from "@docs/utils/docs.constants";
import { MAX_PAGE_SIZE } from "@common/utils/pagination.constants";
import { EXAMPLE_TIME } from "@docs/utils/docs.constants";
import { EXAMPLE_ID } from "@docs/utils/docs.constants";

export const ApiId = (description?: string) =>
  ApiProperty({ format: "uuid", example: EXAMPLE_ID, description });

export const ApiEmail = (description?: string) =>
  ApiProperty({
    format: "email",
    maxLength: 254,
    example: EXAMPLE_EMAIL,
    description,
  });

export const ApiAmount = (description: string) =>
  ApiProperty({
    pattern: "^(0|[1-9][0-9]{0,12})$",
    example: EXAMPLE_AMOUNT,
    description,
  });

export const ApiAmountInput = (description: string) =>
  ApiProperty({
    pattern: "^[1-9][0-9]{0,12}$",
    example: EXAMPLE_AMOUNT,
    description,
  });

export const ApiCurrency = () =>
  ApiProperty({ enum: Currency, enumName: "Currency" });

export const ApiOperationType = () =>
  ApiProperty({ enum: MoneyOperation, enumName: "MoneyOperation" });

export const ApiTimestamp = () =>
  ApiProperty({ format: "date-time", example: EXAMPLE_TIME });

export const ApiNextCursor = () =>
  ApiProperty({
    type: String,
    nullable: true,
    description: "Send it back as cursor for the next page. null is the end.",
  });

export const ApiPageSize = () =>
  ApiPropertyOptional({
    type: "integer",
    minimum: 1,
    maximum: MAX_PAGE_SIZE,
    default: DEFAULT_PAGE_SIZE,
  });

export const ApiTimeFilter = (description: string) =>
  ApiPropertyOptional({ format: "date-time", description });
