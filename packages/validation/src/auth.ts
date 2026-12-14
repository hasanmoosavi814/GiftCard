import { z } from "zod";
import { APP_ROLES } from "@giftcard/types";

const MAX_EMAIL_LENGTH = 254;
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
  .min(6, "Password must be at least 6 characters! ")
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

/** Sign-in payload accepted by the `login` GraphQL mutation. */
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required!"),
});

export type LoginValues = z.infer<typeof loginSchema>;

/** Sign-up payload accepted by the `register` GraphQL mutation. */
export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  fullName: z.string().trim().min(1, "Full name is required!").max(120),
});

export type RegisterValues = z.infer<typeof registerSchema>;
