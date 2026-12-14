import { WalletController } from "@wallet/wallet.controller";
import { WalletService } from "@wallet/wallet.service";
import { Module } from "@nestjs/common";

@Module({ controllers: [WalletController], providers: [WalletService] })
export class WalletModule {}
