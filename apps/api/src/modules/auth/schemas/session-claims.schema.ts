import { z } from "zod";

export const accessClaimsSchema = z.object({ sub: z.uuid(), sid: z.uuid() });

export const refreshClaimsSchema = accessClaimsSchema.extend({
  ver: z.int().nonnegative(),
});
