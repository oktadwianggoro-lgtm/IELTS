/**
 * Minimal pluggable mailer. Sends via SMTP when EMAIL_SERVER_* env vars are
 * set; otherwise logs the message so auth flows stay testable without a real
 * provider (see docs/DECISIONS.md D-014). Swap the "send" branch for a real
 * provider (Resend, SES, ...) when one is configured for production.
 */

import type { Locale } from "@/lib/i18n/dictionary";

type SendMailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

function isEmailConfigured(): boolean {
  return Boolean(process.env.EMAIL_SERVER_HOST && process.env.EMAIL_FROM);
}

export async function sendMail(input: SendMailInput): Promise<void> {
  if (!isEmailConfigured()) {
    console.log(
      `[mailer] EMAIL_SERVER_HOST not configured — logging instead of sending.\n` +
        `  To: ${input.to}\n  Subject: ${input.subject}\n  ${input.text}`,
    );
    return;
  }

  const nodemailer = await import("nodemailer");
  const transport = nodemailer.createTransport({
    host: process.env.EMAIL_SERVER_HOST,
    port: Number(process.env.EMAIL_SERVER_PORT ?? 587),
    auth: process.env.EMAIL_SERVER_USER
      ? { user: process.env.EMAIL_SERVER_USER, pass: process.env.EMAIL_SERVER_PASSWORD }
      : undefined,
  });

  await transport.sendMail({
    to: input.to,
    from: process.env.EMAIL_FROM,
    subject: input.subject,
    html: input.html,
    text: input.text,
  });
}

/**
 * Like `sendMail` but never throws: an SMTP outage must not break the page or
 * action that triggered an optional email (e.g. the dashboard's reminder).
 * Logs the error and reports `{ ok: false }` instead.
 */
export async function trySendMail(input: SendMailInput): Promise<{ ok: boolean }> {
  try {
    await sendMail(input);
    return { ok: true };
  } catch (error) {
    console.error(`[mailer] Failed to send "${input.subject}" to ${input.to}:`, error);
    return { ok: false };
  }
}

/** Emails follow the recipient's UI language; Indonesian is the default. */
export type EmailLocale = Locale;

export function verificationEmail(url: string, locale: EmailLocale = "id") {
  if (locale === "en") {
    return {
      subject: "Verify your Success IELTS email",
      text: `Verify your email by opening this link: ${url}\n\nThe link is valid for 24 hours.`,
      html: `<p>Verify your email by opening the link below:</p><p><a href="${url}">${url}</a></p><p>The link is valid for 24 hours.</p>`,
    };
  }
  return {
    subject: "Verifikasi email Success IELTS Anda",
    text: `Verifikasi email Anda dengan membuka tautan ini: ${url}\n\nTautan berlaku 24 jam.`,
    html: `<p>Verifikasi email Anda dengan membuka tautan berikut:</p><p><a href="${url}">${url}</a></p><p>Tautan berlaku 24 jam.</p>`,
  };
}

export function passwordResetEmail(url: string, locale: EmailLocale = "id") {
  if (locale === "en") {
    return {
      subject: "Reset your Success IELTS password",
      text: `Reset your password by opening this link: ${url}\n\nThe link is valid for 1 hour. Ignore this email if you did not request a password reset.`,
      html: `<p>Reset your password by opening the link below:</p><p><a href="${url}">${url}</a></p><p>The link is valid for 1 hour. Ignore this email if you did not request a password reset.</p>`,
    };
  }
  return {
    subject: "Reset password Success IELTS",
    text: `Reset password Anda dengan membuka tautan ini: ${url}\n\nTautan berlaku 1 jam. Abaikan email ini jika Anda tidak meminta reset password.`,
    html: `<p>Reset password Anda dengan membuka tautan berikut:</p><p><a href="${url}">${url}</a></p><p>Tautan berlaku 1 jam. Abaikan email ini jika Anda tidak meminta reset password.</p>`,
  };
}

/** Sent opportunistically on a dashboard visit (see D-039 — no background
 * scheduler exists yet), at most once per ~20h per user. */
export function dailyReminderEmail(dashboardUrl: string, locale: EmailLocale = "id") {
  if (locale === "en") {
    return {
      subject: "Time to study on Success IELTS",
      text: `Don't forget to set aside some study time today. Open your dashboard: ${dashboardUrl}\n\nYou can turn this reminder off at any time in Profile & Subscription.`,
      html: `<p>Don't forget to set aside some study time today.</p><p><a href="${dashboardUrl}">Open your dashboard</a></p><p>You can turn this reminder off at any time in Profile &amp; Subscription.</p>`,
    };
  }
  return {
    subject: "Waktunya belajar di Success IELTS",
    text: `Jangan lupa luangkan waktu belajar hari ini. Buka dashboard Anda: ${dashboardUrl}\n\nAnda bisa mematikan pengingat ini kapan saja di Profil & Langganan.`,
    html: `<p>Jangan lupa luangkan waktu belajar hari ini.</p><p><a href="${dashboardUrl}">Buka dashboard Anda</a></p><p>Anda bisa mematikan pengingat ini kapan saja di Profil &amp; Langganan.</p>`,
  };
}
