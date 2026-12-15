import { hashPassword, verifyPassword } from "@auth/helpers/password.helper";
import { PUBLIC_USER_SELECT } from "@auth/utils/auth.constants";
import { isUniqueViolation } from "@common/helpers/error.helper";
import { SessionService } from "@auth/services/session.service";
import { PrismaService } from "@database/prisma.service";
import { randomUUID } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { UserStatus } from "@generated/prisma/enums";
import { ErrorCode } from "@common/enums/error-code.enum";
import { AppError } from "@common/errors/app.error";

import type { SignedInUser } from "@auth/types/auth.types";
import type { RegisterDto } from "@auth/dto/register.dto";
import type { LoginDto } from "@auth/dto/login.dto";

@Injectable()
export class AuthService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly sessionsService: SessionService,
  ) {}

  async register({ email, password }: RegisterDto): Promise<SignedInUser> {
    const passwordHash = await hashPassword(password);
    const id = randomUUID();
    const { record, tokens } = this.sessionsService.prepare(id);

    try {
      const user = await this.prismaService.user.create({
        data: {
          id,
          email,
          passwordHash,
          wallet: { create: {} },
          sessions: { create: record },
        },
        select: PUBLIC_USER_SELECT,
      });
      return { user, tokens };
    } catch (error) {
      if (isUniqueViolation(error))
        throw new AppError(ErrorCode.EMAIL_UNAVAILABLE);
      throw error;
    }
  }

  async login({ email, password }: LoginDto): Promise<SignedInUser> {
    const account = await this.prismaService.user.findUnique({
      where: { email },
      select: { ...PUBLIC_USER_SELECT, passwordHash: true, status: true },
    });
    const passwordMatches = await verifyPassword(
      account?.passwordHash,
      password,
    );
    if (!account || !passwordMatches || account.status !== UserStatus.ACTIVE)
      throw new AppError(ErrorCode.INVALID_CREDENTIALS);

    const { record, tokens } = this.sessionsService.prepare(account.id);
    await this.prismaService.session.create({
      data: { ...record, userId: account.id },
      select: { id: true },
    });

    const { id, role } = account;
    return { user: { id, email, role }, tokens };
  }
}
