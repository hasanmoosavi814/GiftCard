import { WalletController } from "@wallet/controllers/wallet.controller";
import { WalletService } from "@wallet/services/wallet.service";
import { Module } from "@nestjs/common";

@Module({ controllers: [WalletController], providers: [WalletService] })
export class WalletModule {}
