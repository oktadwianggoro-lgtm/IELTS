import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { isGuestEmail } from "@/lib/auth/guest";
import { getTr } from "@/lib/i18n/get-tr";
import { LoginForm } from "./login-form";

export async function generateMetadata() {
  const { tr } = await getTr();
  return { title: tr("Masuk", "Sign in") };
}

export default async function LoginPage() {
  // Already signed in as staff/real account: nothing to offer. A guest
  // (automatic, no-login account) may still sign in here as staff.
  const session = await auth();
  if (session?.user && !isGuestEmail(session.user.email)) redirect("/dashboard");

  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
