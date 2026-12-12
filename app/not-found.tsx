import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getTr } from "@/lib/i18n/get-tr";

export default async function NotFound() {
  const { tr } = await getTr();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-brand-teal text-sm font-medium">404</p>
      <h1 className="text-2xl font-semibold tracking-tight">
        {tr("Halaman tidak ditemukan", "Page not found")}
      </h1>
      <p className="text-muted-foreground max-w-md text-sm">
        {tr(
          "Halaman yang Anda cari tidak ada atau sudah dipindahkan. Coba kembali ke beranda.",
          "The page you are looking for doesn't exist or has moved. Try going back to the home page.",
        )}
      </p>
      <Button render={<Link href="/">{tr("Kembali ke Beranda", "Back to Home")}</Link>} />
    </div>
  );
}
