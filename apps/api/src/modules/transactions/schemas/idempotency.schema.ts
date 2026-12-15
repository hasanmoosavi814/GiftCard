import { TransactionStatus } from "@transactions/enums/transaction-status.enum";
import { OperationOutcome } from "@transactions/enums/operation-outcome.enum";
import { ErrorCode } from "@common/enums/error-code.enum";
import { Currency } from "@generated/prisma/enums";
import { z } from "zod";

export const idempotencyKeySchema = z.uuid().toLowerCase();

export const receiptSchema = z.object({
  transactionId: z.uuid(),
  amountMinor: z.string(),
  currency: z.enum(Currency),
  status: z.enum(TransactionStatus),
});

export const storedOutcomeSchema = z.discriminatedUnion("outcome", [
  z.object({
    outcome: z.literal(OperationOutcome.COMPLETED),
    receipt: receiptSchema,
  }),
  z.object({
    outcome: z.literal(OperationOutcome.REJECTED),
    code: z.enum(ErrorCode),
  }),
]);
