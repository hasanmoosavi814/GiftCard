import { serializeMinorUnits } from "@common/helpers/minor-units.helper";
import { PrismaService } from "@database/prisma.service";
import { Injectable } from "@nestjs/common";
import { ErrorCode } from "@common/enums/error-code.enum";
import { AppError } from "@common/errors/app.error";

import type { WalletResponse } from "@wallet/types/wallet.types";

@Injectable()
export class WalletService {
  constructor(private readonly prismaService: PrismaService) {}

  async findOwn(userId: string): Promise<WalletResponse> {
    const wallet = await this.prismaService.wallet.findUnique({
      where: { userId },
      select: { balance: true, currency: true },
    });
    if (!wallet) throw new AppError(ErrorCode.NOT_FOUND);

    return {
      balanceMinor: serializeMinorUnits(wallet.balance),
      currency: wallet.currency,
    };
  }
}
