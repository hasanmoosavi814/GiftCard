import { MoneyOperation } from "@generated/prisma/enums";
import { z } from "zod";

export const transactionTypeSchema = z.enum(MoneyOperation);
