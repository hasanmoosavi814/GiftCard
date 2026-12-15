import { HttpHeader } from "@common/enums/http-header.enum";
import { HttpMethod } from "@common/enums/http-method.enum";

export const API_PREFIX = "api/v1";
export const API_PATH = `/${API_PREFIX}`;
export const LISTEN_HOST = "0.0.0.0";
export const JSON_BODY_LIMIT = "16kb";
export const DISABLED_CACHE = "no-store";
export const SAFE_REQUEST_ID_PATTERN = /^[\w-]{1,64}$/;

export const SAFE_HTTP_METHODS: string[] = [
  HttpMethod.GET,
  HttpMethod.HEAD,
  HttpMethod.OPTIONS,
];

export const CORS_METHODS = [
  HttpMethod.GET,
  HttpMethod.POST,
  HttpMethod.PUT,
  HttpMethod.PATCH,
  HttpMethod.DELETE,
  HttpMethod.OPTIONS,
];
export const CORS_ALLOWED_HEADERS = [
  HttpHeader.CONTENT_TYPE,
  HttpHeader.CSRF_TOKEN,
  HttpHeader.REQUEST_ID,
  HttpHeader.IDEMPOTENCY_KEY,
];
export const CORS_EXPOSED_HEADERS = [
  HttpHeader.IDEMPOTENCY_REPLAYED,
  HttpHeader.REQUEST_ID,
  HttpHeader.RETRY_AFTER,
];
export const CORS_PREFLIGHT_MAX_AGE_SECONDS = 86_400;
