import type { accessClaimsSchema } from "@auth/schemas/session-claims.schema";
import type { refreshClaimsSchema } from "@auth/schemas/session-claims.schema";
import type { AuthenticatedUser } from "@giftcard/types";
import type { RotationOutcome } from "@auth/enums/rotation-outcome.enum";
import type { z } from "zod";

export type AccessClaims = z.infer<typeof accessClaimsSchema>;
export type RefreshClaims = z.infer<typeof refreshClaimsSchema>;

export type SessionTokens = {
  accessToken: string;
  accessExpiresAt: Date;
  refreshToken: string;
  refreshExpiresAt: Date;
};

export type PreparedSession = {
  tokens: SessionTokens;
  record: { id: string; expiresAt: Date; refreshTokenHash: string };
};

export type RotationResult =
  | {
      outcome: RotationOutcome.ROTATED;
      tokens: SessionTokens;
      user: AuthenticatedUser;
    }
  | { outcome: RotationOutcome.SUPERSEDED }
  | { outcome: RotationOutcome.REJECTED };
