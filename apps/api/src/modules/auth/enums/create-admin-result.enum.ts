export enum CreateAdminResult {
  CREATED = "Administrator created.",
  INVALID_CREDENTIALS = "Set a valid ADMIN_EMAIL and ADMIN_PASSWORD; nothing changed.",
  EMAIL_TAKEN = "That email is already registered; nothing changed.",
  FAILED = "Could not create the administrator; check the database connection.",
}
