import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getTr } from "@/lib/i18n/get-tr";
import { LoginForm } from "./login-form";

export async function generateMetadata() {
  const { tr } = await getTr();
  return { title: tr("Masuk", "Sign in") };
}

export default async function LoginPage() {
  // Already signed in: the login form has nothing to offer.
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
