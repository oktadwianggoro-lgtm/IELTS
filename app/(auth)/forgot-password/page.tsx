"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTr } from "@/lib/i18n/locale-provider";
import { forgotPasswordAction, type ActionState } from "../actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  const tr = useTr();
  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending ? tr("Mengirim...", "Sending...") : tr("Kirim tautan reset", "Send reset link")}
    </Button>
  );
}

export default function ForgotPasswordPage() {
  const tr = useTr();
  const [state, formAction] = useActionState<ActionState, FormData>(forgotPasswordAction, null);
  const submitted = Boolean(state?.success);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{tr("Lupa password", "Forgot password")}</CardTitle>
        <CardDescription>
          {tr(
            "Masukkan email akun Anda. Jika terdaftar, kami kirim tautan reset password.",
            "Enter your account email. If it is registered, we will send you a password reset link.",
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" autoComplete="email" required />
            {state?.fieldErrors?.email ? (
              <p className="text-destructive text-xs">{state.fieldErrors.email[0]}</p>
            ) : null}
          </div>
          <SubmitButton />
        </form>
        {submitted ? (
          <p className="text-muted-foreground mt-4 text-sm">
            {tr(
              "Jika email terdaftar, tautan reset password telah dikirim. Periksa kotak masuk Anda.",
              "If the email is registered, a password reset link has been sent. Check your inbox.",
            )}
          </p>
        ) : null}
        <p className="text-muted-foreground mt-4 text-center text-sm">
          <Link href="/login" className="underline underline-offset-2">
            {tr("Kembali ke halaman masuk", "Back to sign in")}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
