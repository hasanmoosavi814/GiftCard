export const RUNTIME_ROLE_PATTERN = /^[a-z_][a-z0-9_]{0,62}$/;

export const RUNTIME_GRANTS = [
  'SELECT, INSERT, UPDATE ("updatedAt") ON "User"',
  'SELECT, INSERT, UPDATE ("balance", "updatedAt") ON "Wallet"',
  'SELECT, INSERT, UPDATE ("refreshTokenHash", "rotationVersion", "revokedAt", "updatedAt") ON "Session"',
  'SELECT, INSERT, UPDATE ("transactionId", "responseStatus", "responseBody") ON "IdempotencyRecord"',
  'SELECT, INSERT ON "FinancialTransaction"',
  'SELECT, INSERT ON "LedgerEntry"',
  'SELECT, INSERT ON "AuditEvent"',
];
