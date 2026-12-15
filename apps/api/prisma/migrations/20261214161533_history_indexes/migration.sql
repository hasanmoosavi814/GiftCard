-- DropIndex
DROP INDEX "FinancialTransaction_sourceWalletId_idx";

-- CreateIndex
CREATE INDEX "User_createdAt_id_idx" ON "User"("createdAt", "id");

-- CreateIndex
CREATE INDEX "User_status_createdAt_id_idx" ON "User"("status", "createdAt", "id");

-- CreateIndex
CREATE INDEX "FinancialTransaction_sourceWalletId_createdAt_id_idx" ON "FinancialTransaction"("sourceWalletId", "createdAt", "id");

-- CreateIndex
CREATE INDEX "FinancialTransaction_destinationWalletId_createdAt_id_idx" ON "FinancialTransaction"("destinationWalletId", "createdAt", "id");
