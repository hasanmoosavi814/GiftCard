CREATE TYPE "SystemAccount" AS ENUM ('DEMO_ISSUANCE');

ALTER TABLE "LedgerEntry"
  ADD COLUMN "systemAccount" "SystemAccount",
  ALTER COLUMN "walletId" DROP NOT NULL,
  ALTER COLUMN "balanceAfter" DROP NOT NULL,
  ADD CONSTRAINT "LedgerEntry_single_account_check"
  CHECK (num_nonnulls("walletId", "systemAccount") = 1),
  ADD CONSTRAINT "LedgerEntry_wallet_balance_check"
  CHECK (("walletId" IS NULL) = ("balanceAfter" IS NULL));

CREATE UNIQUE INDEX "LedgerEntry_transactionId_systemAccount_key" ON "LedgerEntry"("transactionId", "systemAccount");

CREATE INDEX "FinancialTransaction_destinationWalletId_type_createdAt_idx" ON "FinancialTransaction"("destinationWalletId", "type", "createdAt");

DROP INDEX "FinancialTransaction_destinationWalletId_idx";

CREATE FUNCTION "require_balanced_transaction"() RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  checked_id UUID;
  is_balanced BOOLEAN;
BEGIN
  IF TG_TABLE_NAME = 'LedgerEntry' THEN
    checked_id := NEW."transactionId";
  ELSE
    checked_id := NEW."id";
  END IF;

  SELECT
    count(entry."id") = 2
    AND count(*) FILTER (
      WHERE entry."walletId" = posted."destinationWalletId"
        AND entry."amount" = posted."amount"
    ) = 1
    AND count(*) FILTER (
      WHERE entry."amount" = -posted."amount"
        AND CASE posted."type"
          WHEN 'TOP_UP' THEN entry."systemAccount" = 'DEMO_ISSUANCE'
          WHEN 'TRANSFER' THEN entry."walletId" = posted."sourceWalletId"
        END
    ) = 1
  INTO is_balanced
  FROM "FinancialTransaction" AS posted
  LEFT JOIN "LedgerEntry" AS entry ON entry."transactionId" = posted."id"
  WHERE posted."id" = checked_id;

  IF is_balanced IS NOT TRUE THEN
    RAISE EXCEPTION 'transaction % does not have two balanced ledger entries', checked_id;
  END IF;

  RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER "FinancialTransaction_balanced"
  AFTER INSERT ON "FinancialTransaction"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION "require_balanced_transaction"();

CREATE CONSTRAINT TRIGGER "LedgerEntry_balanced"
  AFTER INSERT ON "LedgerEntry"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION "require_balanced_transaction"();
