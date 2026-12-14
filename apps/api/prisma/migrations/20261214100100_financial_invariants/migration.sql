ALTER TABLE "User"
  ADD CONSTRAINT "User_email_normalized_check"
  CHECK ("email" <> '' AND "email" = lower("email") AND "email" !~ '\s');

ALTER TABLE "Wallet"
  ADD CONSTRAINT "Wallet_balance_range_check"
  CHECK ("balance" BETWEEN 0 AND 1000000000000);

ALTER TABLE "Session"
  ADD CONSTRAINT "Session_rotationVersion_nonnegative_check"
  CHECK ("rotationVersion" >= 0);

ALTER TABLE "FinancialTransaction"
  ADD CONSTRAINT "FinancialTransaction_amount_range_check"
  CHECK ("amount" BETWEEN 1 AND 1000000000000),
  ADD CONSTRAINT "FinancialTransaction_wallets_match_type_check"
  CHECK (
    ("type" = 'TOP_UP' AND "sourceWalletId" IS NULL)
    OR (
      "type" = 'TRANSFER'
      AND "sourceWalletId" IS NOT NULL
      AND "sourceWalletId" <> "destinationWalletId"
    )
  );

ALTER TABLE "LedgerEntry"
  ADD CONSTRAINT "LedgerEntry_amount_range_check"
  CHECK ("amount" <> 0 AND "amount" BETWEEN -1000000000000 AND 1000000000000),
  ADD CONSTRAINT "LedgerEntry_balanceAfter_range_check"
  CHECK ("balanceAfter" BETWEEN 0 AND 1000000000000);

ALTER TABLE "IdempotencyRecord"
  ADD CONSTRAINT "IdempotencyRecord_key_not_blank_check"
  CHECK (btrim("key") <> ''),
  ADD CONSTRAINT "IdempotencyRecord_requestHash_sha256_check"
  CHECK ("requestHash" ~ '^[0-9a-f]{64}$'),
  ADD CONSTRAINT "IdempotencyRecord_response_complete_check"
  CHECK (("responseStatus" IS NULL) = ("responseBody" IS NULL));

CREATE FUNCTION "reject_financial_record_change"() RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION '% on "%" is not allowed', TG_OP, TG_TABLE_NAME;
END;
$$;

CREATE TRIGGER "FinancialTransaction_append_only"
  BEFORE UPDATE OR DELETE OR TRUNCATE ON "FinancialTransaction"
  FOR EACH STATEMENT EXECUTE FUNCTION "reject_financial_record_change"();

CREATE TRIGGER "LedgerEntry_append_only"
  BEFORE UPDATE OR DELETE OR TRUNCATE ON "LedgerEntry"
  FOR EACH STATEMENT EXECUTE FUNCTION "reject_financial_record_change"();

CREATE TRIGGER "AuditEvent_append_only"
  BEFORE UPDATE OR DELETE OR TRUNCATE ON "AuditEvent"
  FOR EACH STATEMENT EXECUTE FUNCTION "reject_financial_record_change"();

CREATE TRIGGER "IdempotencyRecord_retained"
  BEFORE DELETE OR TRUNCATE ON "IdempotencyRecord"
  FOR EACH STATEMENT EXECUTE FUNCTION "reject_financial_record_change"();
