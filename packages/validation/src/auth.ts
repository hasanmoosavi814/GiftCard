import { z } from "zod";
import { APP_ROLES } from "@giftcard/types";

const MAX_EMAIL_LENGTH = 254;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Email is required!")
  .max(MAX_EMAIL_LENGTH, "Email is not correct!")
  .refine((v) => emailRegex.test(v), "Email is not correct!");

export const passwordSchema = z
  .string()
  .min(1, "Password is required!")
  .min(MIN_PASSWORD_LENGTH, "Password must be at least 8 characters!")
  .max(MAX_PASSWORD_LENGTH, "Password is too long!")
  .regex(/\d/, "Password must contain at least one number!");

export const roleSchema = z.enum(APP_ROLES);

/**
 * Sign-up / credential block schema.
 *
 * Kept byte-for-byte compatible with the pre-monorepo
 * `src/lib/auth/auth-schema.ts` so existing form error copy is unchanged.
 */
export const credentialsSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z
      .string()
      .min(1, "Password repetition required!")
      .min(6, "Password repetition required!"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export type CredentialsValues = z.infer<typeof credentialsSchema>;

/** Sign-in payload accepted by `POST /auth/login`. */
export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, "Password is required!")
    .max(MAX_PASSWORD_LENGTH, "Password is too long!"),
});

export type LoginValues = z.infer<typeof loginSchema>;

/** Sign-up payload accepted by `POST /auth/register`. */
export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export type RegisterValues = z.infer<typeof registerSchema>;
