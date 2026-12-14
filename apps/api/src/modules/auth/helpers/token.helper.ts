import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { MILLISECONDS_PER_SECOND } from "@auth/utils/session.constants";
import { CSRF_TOKEN_BYTES } from "@auth/utils/auth.constants";

export const createCsrfToken = (): string =>
  randomBytes(CSRF_TOKEN_BYTES).toString("base64url");

export const digestToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");

export const areTokensEqual = (first: string, second: string): boolean =>
  timingSafeEqual(
    Buffer.from(digestToken(first)),
    Buffer.from(digestToken(second)),
  );

export const toJwtTime = (date: Date): number =>
  Math.floor(date.getTime() / MILLISECONDS_PER_SECOND);
