import { digestToken, toJwtTime } from "@auth/helpers/token.helper";
import { buildActiveSessionFilter } from "@auth/helpers/session.helper";
import { refreshClaimsSchema } from "@auth/schemas/session-claims.schema";
import { accessClaimsSchema } from "@auth/schemas/session-claims.schema";
import { ACCESS_TOKEN_TTL_MS } from "@auth/utils/session.constants";
import { PUBLIC_USER_SELECT } from "@auth/utils/auth.constants";
import { Injectable, Logger } from "@nestjs/common";
import { RotationOutcome } from "@auth/enums/rotation-outcome.enum";
import { LogEvent } from "@common/enums/log-event.enum";
import { SESSION_TTL_MS } from "@auth/utils/session.constants";
import { JWT_ALGORITHM } from "@auth/utils/session.constants";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "@database/prisma.service";
import { JwtService } from "@nestjs/jwt";
import { randomUUID } from "node:crypto";
import { ConfigKey } from "@config/enums/config-key.enum";

import type { AccessClaims, RefreshClaims } from "@auth/types/session.types";
import type { PreparedSession } from "@auth/types/session.types";
import type { RotationResult } from "@auth/types/session.types";
import type { SessionTokens } from "@auth/types/session.types";
import type { AuthenticatedUser } from "@giftcard/types";
import type { JwtConfig } from "@config/types/config.types";
import type { ZodType } from "zod";

@Injectable()
export class SessionService {
  private readonly logger = new Logger(SessionService.name);
  private readonly jwtConfig: JwtConfig;

  constructor(
    private readonly prismaService: PrismaService,
    private readonly jwtService: JwtService,
    configService: ConfigService,
  ) {
    this.jwtConfig = configService.getOrThrow<JwtConfig>(ConfigKey.JWT);
  }

  prepare(userId: string): PreparedSession {
    const id = randomUUID();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    const tokens = this.issueTokens(
      { sub: userId, sid: id, ver: 0 },
      expiresAt,
    );

    return {
      tokens,
      record: {
        id,
        expiresAt,
        refreshTokenHash: digestToken(tokens.refreshToken),
      },
    };
  }

  async authenticate(
    accessToken: string | undefined,
  ): Promise<AuthenticatedUser | null> {
    const claims = this.verifyAccess(accessToken);
    if (!claims) return null;

    const session = await this.prismaService.session.findFirst({
      where: buildActiveSessionFilter(claims),
      select: { user: { select: PUBLIC_USER_SELECT } },
    });
    return session?.user ?? null;
  }

  async rotate(refreshToken: string | undefined): Promise<RotationResult> {
    const claims = this.verifyRefresh(refreshToken);
    if (!refreshToken || !claims) return { outcome: RotationOutcome.REJECTED };

    const session = await this.prismaService.session.findFirst({
      where: buildActiveSessionFilter(claims),
      select: {
        expiresAt: true,
        rotationVersion: true,
        refreshTokenHash: true,
        user: { select: PUBLIC_USER_SELECT },
      },
    });
    if (!session) return { outcome: RotationOutcome.REJECTED };

    const refreshTokenHash = digestToken(refreshToken);
    if (
      session.rotationVersion !== claims.ver ||
      session.refreshTokenHash !== refreshTokenHash
    ) {
      await this.revokeById(claims.sid);
      this.logger.warn(LogEvent.REFRESH_TOKEN_REUSED, {
        sessionId: claims.sid,
        actorId: claims.sub,
      });
      return { outcome: RotationOutcome.REJECTED };
    }

    const tokens = this.issueTokens(
      { ...claims, ver: claims.ver + 1 },
      session.expiresAt,
    );
    const { count } = await this.prismaService.session.updateMany({
      where: {
        id: claims.sid,
        revokedAt: null,
        rotationVersion: claims.ver,
        refreshTokenHash,
      },
      data: {
        rotationVersion: { increment: 1 },
        refreshTokenHash: digestToken(tokens.refreshToken),
      },
    });

    return count === 1
      ? { outcome: RotationOutcome.ROTATED, tokens, user: session.user }
      : { outcome: RotationOutcome.SUPERSEDED };
  }

  async revoke(
    refreshToken: string | undefined,
    accessToken: string | undefined,
  ): Promise<void> {
    const claims =
      this.verifyRefresh(refreshToken) ?? this.verifyAccess(accessToken);
    if (claims) await this.revokeById(claims.sid);
  }

  private async revokeById(id: string): Promise<void> {
    await this.prismaService.session.updateMany({
      where: { id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private issueTokens(
    { sub, sid, ver }: RefreshClaims,
    refreshExpiresAt: Date,
  ): SessionTokens {
    const accessExpiresAt = new Date(
      Math.min(Date.now() + ACCESS_TOKEN_TTL_MS, refreshExpiresAt.getTime()),
    );

    return {
      accessExpiresAt,
      refreshExpiresAt,
      accessToken: this.jwtService.sign(
        { sub, sid, exp: toJwtTime(accessExpiresAt) },
        { secret: this.jwtConfig.accessSecret, algorithm: JWT_ALGORITHM },
      ),
      refreshToken: this.jwtService.sign(
        { sub, sid, ver, exp: toJwtTime(refreshExpiresAt) },
        { secret: this.jwtConfig.refreshSecret, algorithm: JWT_ALGORITHM },
      ),
    };
  }

  private verifyAccess(token: string | undefined): AccessClaims | null {
    return this.verify(token, this.jwtConfig.accessSecret, accessClaimsSchema);
  }

  private verifyRefresh(token: string | undefined): RefreshClaims | null {
    return this.verify(
      token,
      this.jwtConfig.refreshSecret,
      refreshClaimsSchema,
    );
  }

  private verify<TClaims>(
    token: string | undefined,
    secret: string,
    schema: ZodType<TClaims>,
  ): TClaims | null {
    if (!token) return null;

    try {
      const payload: unknown = this.jwtService.verify(token, {
        secret,
        algorithms: [JWT_ALGORITHM],
      });
      return schema.safeParse(payload).data ?? null;
    } catch {
      return null;
    }
  }
}
