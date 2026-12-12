"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTr } from "@/lib/i18n/locale-provider";
import { registerAction, type ActionState } from "../actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  const tr = useTr();
  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending ? tr("Memproses...", "Processing...") : tr("Daftar", "Sign up")}
    </Button>
  );
}

export function RegisterForm() {
  const tr = useTr();
  const [state, formAction] = useActionState<ActionState, FormData>(registerAction, null);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{tr("Buat akun Success IELTS", "Create a Success IELTS account")}</CardTitle>
        <CardDescription>
          {tr("Mulai jalur belajar IELTS Anda, gratis.", "Start your IELTS learning path for free.")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">{tr("Nama", "Name")}</Label>
            <Input id="name" name="name" autoComplete="name" required />
            {state?.fieldErrors?.name ? (
              <p className="text-destructive text-xs">{state.fieldErrors.name[0]}</p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" autoComplete="email" required />
            {state?.fieldErrors?.email ? (
              <p className="text-destructive text-xs">{state.fieldErrors.email[0]}</p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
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
        <p className="text-muted-foreground mt-4 text-center text-sm">
          {tr("Sudah punya akun?", "Already have an account?")}{" "}
          <Link href="/login" className="text-brand-navy underline underline-offset-2">
            {tr("Masuk", "Sign in")}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
