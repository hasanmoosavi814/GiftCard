/**
 * Ports and URLs used across the monorepo.
 *
 * These are *defaults*: every value can be overridden with an environment
 * variable so that the same code runs locally, in Docker and in CI.
 */
export const DEFAULT_FRONT_PORT = 3000;
export const DEFAULT_API_PORT = 4000;

export const DEFAULT_FRONT_URL = `http://localhost:${DEFAULT_FRONT_PORT}`;
export const DEFAULT_API_URL = `http://localhost:${DEFAULT_API_PORT}`;

/** Cookie holding the signed-in user's role (read by the Next.js middleware). */
export const ROLE_COOKIE_NAME = "role";
