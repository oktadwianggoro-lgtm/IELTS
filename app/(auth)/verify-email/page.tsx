import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/db";
import { getTr } from "@/lib/i18n/get-tr";

async function verifyToken(token: string): Promise<"verified" | "invalid"> {
  const record = await prisma.verificationToken.findUnique({ where: { token } });
  if (!record || record.expires < new Date()) {
    if (record) {
      await prisma.verificationToken.delete({ where: { token } }).catch(() => undefined);
    }
    return "invalid";
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { email: record.identifier },
      data: { emailVerified: new Date() },
    }),
    prisma.verificationToken.delete({ where: { token } }),
  ]);

  return "verified";
}

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const { tr } = await getTr();

  if (!token) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{tr("Periksa email Anda", "Check your email")}</CardTitle>
          <CardDescription>
            {tr(
              "Kami mengirim tautan verifikasi ke email Anda. Buka email tersebut dan klik tautannya untuk memverifikasi akun.",
              "We sent a verification link to your email. Open that email and click the link to verify your account.",
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            render={<Link href="/dashboard">{tr("Lanjut ke Beranda", "Continue to Home")}</Link>}
            variant="outline"
            className="w-full"
          />
        </CardContent>
      </Card>
    );
  }

  const result = await verifyToken(token);

  if (result === "verified") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{tr("Email terverifikasi", "Email verified")}</CardTitle>
          <CardDescription>
            {tr("Terima kasih, email Anda sudah terverifikasi.", "Thank you, your email has been verified.")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            render={<Link href="/dashboard">{tr("Lanjut ke Beranda", "Continue to Home")}</Link>}
            className="w-full"
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{tr("Tautan tidak valid", "Invalid link")}</CardTitle>
        <CardDescription>
          {tr(
            "Tautan verifikasi tidak valid, sudah kedaluwarsa, atau sudah dipakai. Jika email Anda sudah terverifikasi, Anda bisa langsung masuk.",
            "This verification link is invalid, has expired, or has already been used. If your email is already verified, you can sign in directly.",
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button
          render={<Link href="/login">{tr("Ke halaman masuk", "Go to sign in")}</Link>}
          variant="outline"
          className="w-full"
        />
      </CardContent>
    </Card>
  );
}
