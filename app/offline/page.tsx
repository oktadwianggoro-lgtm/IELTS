import type { Metadata } from "next";
import { Logo } from "@/components/layout/logo";

export const metadata: Metadata = {
  title: "Anda sedang offline / You are offline",
};

/**
 * Served by public/sw.js when a navigation to the public shell fails with
 * no network and nothing cached yet — see D-042 for why this fallback only
 * covers the public shell, never authenticated or exam pages.
 *
 * Shown in both languages at once: the page is precached by the service
 * worker as static HTML, so it cannot follow the locale cookie.
 */
export default function OfflinePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <Logo />
      <h1 className="text-2xl font-semibold tracking-tight">Anda sedang offline</h1>
      <p className="text-muted-foreground max-w-md text-sm">
        Halaman ini butuh koneksi internet dan belum pernah dibuka di perangkat ini, jadi belum
        tersimpan untuk dibuka offline. Coba lagi setelah tersambung ke internet.
      </p>
      <div lang="en" className="border-border mt-2 border-t pt-4">
        <h2 className="text-lg font-semibold tracking-tight">You are offline</h2>
        <p className="text-muted-foreground max-w-md text-sm">
          This page needs an internet connection and hasn&apos;t been opened on this device before,
          so it isn&apos;t saved for offline use yet. Try again once you are connected.
        </p>
      </div>
    </div>
  );
}
