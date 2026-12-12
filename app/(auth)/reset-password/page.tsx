"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTr } from "@/lib/i18n/locale-provider";
import { resetPasswordAction, type ActionState } from "../actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  const tr = useTr();
  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending ? tr("Menyimpan...", "Saving...") : tr("Simpan password baru", "Save new password")}
    </Button>
  );
}

export default function ResetPasswordPage() {
  const tr = useTr();
  const [state, formAction] = useActionState<ActionState, FormData>(resetPasswordAction, null);
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  if (state?.success) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{tr("Password berhasil diubah", "Password changed")}</CardTitle>
          <CardDescription>
            {tr("Silakan masuk dengan password baru Anda.", "Please sign in with your new password.")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            render={<Link href="/login">{tr("Ke halaman masuk", "Go to sign in")}</Link>}
            className="w-full"
          />
        </CardContent>
      </Card>
    );
  }

  if (!token) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{tr("Tautan tidak valid", "Invalid link")}</CardTitle>
          <CardDescription>
            {tr(
              "Buka tautan reset password dari email Anda, atau minta tautan baru.",
              "Open the password reset link from your email, or request a new one.",
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            render={
              <Link href="/forgot-password">{tr("Minta tautan reset", "Request a reset link")}</Link>
            }
            variant="outline"
            className="w-full"
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{tr("Atur password baru", "Set a new password")}</CardTitle>
        <CardDescription>
          {tr("Pilih password baru untuk akun Anda.", "Choose a new password for your account.")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="token" value={token} />
          <div className="space-y-1.5">
            <Label htmlFor="password">{tr("Password baru", "New password")}</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
            />
            <p className="text-muted-foreground text-xs">
              {tr(
                "Minimal 8 karakter, mengandung huruf dan angka.",
                "At least 8 characters, including a letter and a number.",
              )}
            </p>
            {state?.fieldErrors?.password ? (
              <p className="text-destructive text-xs">{state.fieldErrors.password[0]}</p>
            ) : null}
          </div>
          {state?.error ? <p className="text-destructive text-sm">{state.error}</p> : null}
          <SubmitButton />
        </form>
      </CardContent>
    </Card>
  );
}
