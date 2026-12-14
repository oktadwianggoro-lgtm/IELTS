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
import { loginAction, type ActionState } from "../actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  const tr = useTr();
  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending ? tr("Memproses...", "Processing...") : tr("Masuk", "Sign in")}
    </Button>
  );
}

export function LoginForm() {
  const tr = useTr();
  const [state, formAction] = useActionState<ActionState, FormData>(loginAction, null);
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") ?? "/dashboard";

  return (
    <Card>
      <CardHeader>
        <CardTitle>{tr("Masuk ke Success IELTS", "Sign in to Success IELTS")}</CardTitle>
        <CardDescription>
          {tr("Lanjutkan jalur belajar IELTS Anda.", "Continue your IELTS learning path.")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="callbackUrl" value={callbackUrl} />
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
              autoComplete="current-password"
              required
            />
            {state?.fieldErrors?.password ? (
              <p className="text-destructive text-xs">{state.fieldErrors.password[0]}</p>
            ) : null}
          </div>
          {state?.error ? <p className="text-destructive text-sm">{state.error}</p> : null}
          <SubmitButton />
        </form>
        <div className="text-muted-foreground mt-4 flex flex-col gap-2 text-center text-sm">
          <Link href="/forgot-password" className="underline underline-offset-2">
            {tr("Lupa password?", "Forgot password?")}
          </Link>
          <p>
            {tr(
              "Login hanya untuk staf (admin/guru). Untuk belajar tidak perlu login —",
              "Login is for staff (admin/teacher) only. No login is needed to study —",
            )}{" "}
            <Link href="/dashboard" prefetch={false} className="text-brand-navy underline underline-offset-2">
              {tr("langsung mulai", "start now")}
            </Link>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
