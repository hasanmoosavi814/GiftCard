export enum ProvisionResult {
  PROVISIONED = "The API database role has exactly the privileges it needs.",
  INVALID_URLS = "DATABASE_URL needs a lowercase user name and a password, and DATABASE_URL_UNPOOLED must be the owner connection; nothing changed.",
  OWNER_ROLE = "DATABASE_URL must not use the database owner; nothing changed.",
  FAILED = "Could not provision the API database role; check the owner connection and that migrations are applied.",
}
