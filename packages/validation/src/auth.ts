import { z } from "zod";
import { APP_ROLES } from "@giftcard/types";
import { ValidationMessage } from "./messages";

const MAX_EMAIL_LENGTH = 254;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, ValidationMessage.EMAIL_REQUIRED)
  .max(MAX_EMAIL_LENGTH, ValidationMessage.EMAIL_INVALID)
  .refine((v) => emailRegex.test(v), ValidationMessage.EMAIL_INVALID);

export const passwordSchema = z
  .string()
  .min(1, ValidationMessage.PASSWORD_REQUIRED)
  .min(MIN_PASSWORD_LENGTH, ValidationMessage.PASSWORD_TOO_SHORT)
  .max(MAX_PASSWORD_LENGTH, ValidationMessage.PASSWORD_TOO_LONG)
  .regex(/\d/, ValidationMessage.PASSWORD_NEEDS_DIGIT);

export const roleSchema = z.enum(APP_ROLES);

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, ValidationMessage.PASSWORD_REQUIRED)
    .max(MAX_PASSWORD_LENGTH, ValidationMessage.PASSWORD_TOO_LONG),
});

export type LoginValues = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export type RegisterValues = z.infer<typeof registerSchema>;
