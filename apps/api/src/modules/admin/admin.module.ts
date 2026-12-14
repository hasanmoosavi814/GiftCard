import { TransactionsModule } from "@transactions";
import { AdminController } from "@admin/admin.controller";
import { AdminService } from "@admin/admin.service";
import { Module } from "@nestjs/common";

@Module({
  imports: [TransactionsModule],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
