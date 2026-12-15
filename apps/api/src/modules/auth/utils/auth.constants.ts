import { API_PATH } from "@common/utils/http.constants";
import { AuthRoute } from "@auth/enums/auth-route.enum";

export const AUTH_PATH = `${API_PATH}/${AuthRoute.ROOT}`;

export const CSRF_TOKEN_BYTES = 32;
export const UNKNOWN_USER_PASSWORD_BYTES = 32;

export const DEFAULT_RATE_LIMIT = { ttl: 60_000, limit: 100 };
export const CREDENTIAL_RATE_LIMIT = { default: { limit: 10 } };
export const REFRESH_RATE_LIMIT = { default: { limit: 30 } };

export const PUBLIC_USER_SELECT = {
  id: true,
  email: true,
  role: true,
} as const;
