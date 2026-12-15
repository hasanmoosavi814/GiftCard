export enum DatabaseLogMessage {
  CONNECTED = "Connected to PostgreSQL",
  OWNER_CONNECTION = "The API is connected as the database owner, which can switch off the ledger protections. Use the limited role from npm run db:provision.",
  HEALTH_CHECK_FAILED = "Database health check failed",
}
