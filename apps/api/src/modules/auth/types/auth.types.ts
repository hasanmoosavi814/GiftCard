import type { AuthenticatedUser } from "@giftcard/types";
import type { SessionTokens } from "@auth/types/session.types";
import type { Request } from "express";

export type AuthenticatedRequest = Request & { user?: AuthenticatedUser };

export type CsrfTokenResponse = { csrfToken: string };

export type SignedInUser = {
  user: AuthenticatedUser;
  tokens: SessionTokens;
};
