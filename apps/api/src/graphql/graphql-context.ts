import type { Request, Response } from "express";
import type { AuthenticatedUser } from "@giftcard/types";

/**
 * Shape of the object every resolver receives as `context`.
 *
 * `user` is populated by `GqlAuthGuard` after the JWT is verified — it is
 * intentionally absent (not `null`) on unauthenticated requests so that a
 * missing guard is a type error rather than a silent anonymous access.
 */
export interface GraphQLContext {
  req: Request;
  res: Response;
  user?: AuthenticatedUser;
  /** Correlates the log lines emitted for a single operation. */
  requestId: string;
}

export function createGraphQLContext(ctx: {
  req: Request;
  res: Response;
}): GraphQLContext {
  const headerId = ctx.req.headers["x-request-id"];

  return {
    req: ctx.req,
    res: ctx.res,
    requestId:
      (Array.isArray(headerId) ? headerId[0] : headerId) ??
      globalThis.crypto.randomUUID(),
  };
}
