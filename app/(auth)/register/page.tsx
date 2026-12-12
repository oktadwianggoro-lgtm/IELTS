import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getTr } from "@/lib/i18n/get-tr";
import { RegisterForm } from "./register-form";

export async function generateMetadata() {
  const { tr } = await getTr();
  return { title: tr("Daftar", "Sign up") };
}

export default async function RegisterPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return <RegisterForm />;
}
