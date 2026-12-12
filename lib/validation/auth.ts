import { z } from "zod";
import { makeTr, type Tr } from "@/lib/i18n/tr";

/**
 * At least 8 chars, one letter and one number. Deliberately not stricter —
 * long passphrases should pass without forcing symbol gymnastics.
 *
 * Every schema comes as a factory taking `tr` so its messages follow the UI
 * language; the plain exports are the Indonesian (default) instances.
 */
function makePasswordSchema(tr: Tr) {
  return z
    .string()
    .min(8, tr("Minimal 8 karakter", "At least 8 characters"))
    .max(100)
    .regex(/[a-zA-Z]/, tr("Harus mengandung huruf", "Must contain a letter"))
    .regex(/[0-9]/, tr("Harus mengandung angka", "Must contain a number"));
}

function makeEmail(tr: Tr) {
  return z
    .string()
    .trim()
    .toLowerCase()
    .email(tr("Email tidak valid", "Invalid email address"));
}

export function makeRegisterSchema(tr: Tr) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(2, tr("Minimal 2 karakter", "At least 2 characters"))
      .max(100),
    email: makeEmail(tr),
    password: makePasswordSchema(tr),
  });
}

export function makeLoginSchema(tr: Tr) {
  return z.object({
    email: makeEmail(tr),
    password: z.string().min(1, tr("Password wajib diisi", "Password is required")),
  });
}

export function makeForgotPasswordSchema(tr: Tr) {
  return z.object({ email: makeEmail(tr) });
}

export function makeResetPasswordSchema(tr: Tr) {
  return z.object({
    token: z.string().min(1),
    password: makePasswordSchema(tr),
  });
}

const trId = makeTr("id");

export const registerSchema = makeRegisterSchema(trId);
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = makeLoginSchema(trId);
export type LoginInput = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = makeForgotPasswordSchema(trId);
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = makeResetPasswordSchema(trId);
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
