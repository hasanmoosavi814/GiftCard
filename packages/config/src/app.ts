/**
 * Ports and URLs used across the monorepo.
 *
 * These are *defaults*: every value can be overridden with an environment
 * variable so that the same code runs locally, in Docker and in CI.
 */
export const DEFAULT_FRONT_PORT = 3000;
export const DEFAULT_API_PORT = 4000;

/** Path the NestJS app mounts the Apollo driver on. */
export const GRAPHQL_PATH = "/graphql";

export const DEFAULT_FRONT_URL = `http://localhost:${DEFAULT_FRONT_PORT}`;
export const DEFAULT_API_URL = `http://localhost:${DEFAULT_API_PORT}`;
export const DEFAULT_GRAPHQL_ENDPOINT = `${DEFAULT_API_URL}${GRAPHQL_PATH}`;

/** Cookie holding the signed-in user's role (read by the Next.js middleware). */
export const ROLE_COOKIE_NAME = "role";
/** Cookie holding the API access token. */
export const ACCESS_TOKEN_COOKIE_NAME = "access_token";
/** Cookie holding the API refresh token. */
export const REFRESH_TOKEN_COOKIE_NAME = "refresh_token";

export const ACCESS_TOKEN_TTL = "15m";
export const REFRESH_TOKEN_TTL = "7d";
/** Seconds — mirrors REFRESH_TOKEN_TTL, used for cookie `maxAge`. */
export const REFRESH_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7;
