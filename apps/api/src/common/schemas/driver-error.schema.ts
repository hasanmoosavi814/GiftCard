import { z } from "zod";

const driverErrorSchema = z.object({
  cause: z.object({ originalCode: z.string() }),
});

export const databaseErrorSchema = z.union([
  z
    .object({ meta: z.object({ driverAdapterError: driverErrorSchema }) })
    .transform(({ meta }) => meta.driverAdapterError.cause.originalCode),
  driverErrorSchema.transform(({ cause }) => cause.originalCode),
]);
