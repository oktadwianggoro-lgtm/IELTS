"use server";

import { AuthError } from "next-auth";
import { signIn, auth } from "@/auth";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import {
  generateToken,
  minutesFromNow,
  EMAIL_VERIFICATION_TTL_MINUTES,
  PASSWORD_RESET_TTL_MINUTES,
} from "@/lib/auth/tokens";
import {
  sendMail,
  trySendMail,
  verificationEmail,
  passwordResetEmail,
} from "@/lib/email/mailer";
import {
  makeRegisterSchema,
  makeLoginSchema,
  makeForgotPasswordSchema,
  makeResetPasswordSchema,
} from "@/lib/validation/auth";
import { getTr } from "@/lib/i18n/get-tr";
import type { Locale } from "@/lib/i18n/dictionary";

export type ActionState = {
  error?: string;
  fieldErrors?: Record<string, string[]>;
  success?: boolean;
} | null;

function appUrl(path: string): string {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  return `${base}${path}`;
}

/** Non-fatal: the account already exists, and the user can resend later. */
async function issueVerificationToken(email: string, locale: Locale): Promise<boolean> {
  const token = generateToken();
  await prisma.verificationToken.create({
    data: { identifier: email, token, expires: minutesFromNow(EMAIL_VERIFICATION_TTL_MINUTES) },
  });
  const { subject, html, text } = verificationEmail(
    appUrl(`/verify-email?token=${token}`),
    locale,
  );
  const { ok } = await trySendMail({ to: email, subject, html, text });
  return ok;
}

export async function registerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { tr, locale } = await getTr();
  const parsed = makeRegisterSchema(tr).safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const { name, email, password } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { fieldErrors: {
        email: [tr("Email sudah terdaftar. Silakan masuk.", "This email is already registered. Please sign in.")],
      } };
  }

  const passwordHash = await hashPassword(password);
  await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      profile: { create: {} },
      preference: { create: { interfaceLanguage: locale === "en" ? "EN" : "ID" } },
    },
  });

  await issueVerificationToken(email, locale);

  try {
    await signIn("credentials", { email, password, redirectTo: "/onboarding" });
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        error: tr(
          "Akun dibuat, tetapi auto-login gagal. Silakan masuk manual.",
          "Your account was created, but automatic sign-in failed. Please sign in manually.",
        ),
      };
    }
    throw error;
  }
  return null;
}

export async function resendVerificationAction(): Promise<ActionState> {
  const { tr, locale } = await getTr();
  const session = await auth();
  if (!session?.user?.id) {
    return { error: tr("Anda harus masuk terlebih dahulu.", "You need to sign in first.") };
  }
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user || user.emailVerified) {
    return { success: true };
  }
  const sent = await issueVerificationToken(user.email, locale);
  if (!sent) {
    return {
      error: tr(
        "Email verifikasi gagal dikirim. Coba lagi beberapa saat lagi.",
        "The verification email could not be sent. Please try again shortly.",
      ),
    };
  }
  return { success: true };
}

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { tr } = await getTr();
  const parsed = makeLoginSchema(tr).safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const callbackUrl = (formData.get("callbackUrl") as string | null) || "/dashboard";

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirectTo: callbackUrl,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      if (error.type === "CredentialsSignin") {
        return { error: tr("Email atau password salah.", "Incorrect email or password.") };
      }
      return { error: tr("Gagal masuk. Silakan coba lagi.", "Sign-in failed. Please try again.") };
    }
    throw error;
  }
  return null;
}

export async function forgotPasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { tr, locale } = await getTr();
  const parsed = makeForgotPasswordSchema(tr).safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  // Always behave the same whether or not the account exists, so the form
  // can't be used to enumerate registered emails.
  if (user) {
    const token = generateToken();
    await prisma.passwordResetToken.create({
      data: { userId: user.id, token, expiresAt: minutesFromNow(PASSWORD_RESET_TTL_MINUTES) },
    });
    const { subject, html, text } = passwordResetEmail(
      appUrl(`/reset-password?token=${token}`),
      locale,
    );
    await sendMail({ to: user.email, subject, html, text });
  }

  return { success: true };
}

export async function resetPasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { tr } = await getTr();
  const parsed = makeResetPasswordSchema(tr).safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const resetToken = await prisma.passwordResetToken.findUnique({
    where: { token: parsed.data.token },
  });
  if (!resetToken || resetToken.usedAt || resetToken.expiresAt < new Date()) {
    return {
      error: tr(
        "Tautan reset password tidak valid atau sudah kedaluwarsa.",
        "This password reset link is invalid or has expired.",
      ),
    };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  await prisma.$transaction([
    prisma.user.update({ where: { id: resetToken.userId }, data: { passwordHash } }),
    prisma.passwordResetToken.update({
      where: { id: resetToken.id },
      data: { usedAt: new Date() },
    }),
  ]);

  return { success: true };
}
