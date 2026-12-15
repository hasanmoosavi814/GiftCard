import { EARLIEST_FILTER_TIME } from "@common/utils/pagination.constants";
import { PAGE_SIZE_PATTERN } from "@common/utils/pagination.constants";
import { MAX_CURSOR_LENGTH } from "@common/utils/pagination.constants";
import { MAX_PAGE_SIZE } from "@common/utils/pagination.constants";
import { z } from "zod";

export const pageSizeSchema = z
  .string()
  .regex(PAGE_SIZE_PATTERN)
  .refine((value) => Number(value) <= MAX_PAGE_SIZE);

export const timestampSchema = z.iso
  .datetime({ offset: true })
  .refine((value) => Date.parse(value) >= EARLIEST_FILTER_TIME);

export const cursorPositionSchema = z
  .tuple([timestampSchema, z.uuid()])
  .transform(([createdAt, id]) => ({ createdAt: new Date(createdAt), id }));

export const cursorSchema = z
  .base64url()
  .max(MAX_CURSOR_LENGTH)
  .refine((value) => {
    try {
      const position: unknown = JSON.parse(
        Buffer.from(value, "base64url").toString("utf8"),
      );
      return cursorPositionSchema.safeParse(position).success;
    } catch {
      return false;
    }
  });
