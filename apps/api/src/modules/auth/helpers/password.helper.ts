import { UNKNOWN_USER_PASSWORD_BYTES } from "@auth/utils/auth.constants";
import { argon2id, hash, verify } from "argon2";
import { randomBytes } from "node:crypto";

export const hashPassword = (password: string): Promise<string> =>
  hash(password, { type: argon2id });

let unknownUserHash: Promise<string> | undefined;

const getUnknownUserHash = (): Promise<string> =>
  (unknownUserHash ??= hashPassword(
    randomBytes(UNKNOWN_USER_PASSWORD_BYTES).toString("base64url"),
  ));

export const verifyPassword = async (
  passwordHash: string | undefined,
  password: string,
): Promise<boolean> => {
  const matches = await verify(
    passwordHash ?? (await getUnknownUserHash()),
    password,
  );
  return matches && passwordHash !== undefined;
};
