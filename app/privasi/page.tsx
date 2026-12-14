import Link from "next/link";
import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Disclaimer } from "@/components/disclaimer";
import { Logo } from "@/components/layout/logo";
import { getSession } from "@/lib/auth/rbac";
import { getTr } from "@/lib/i18n/get-tr";
import { intlLocale } from "@/lib/i18n/tr";

/** Bump whenever the content of this policy changes. */
const LAST_UPDATED = new Date("2026-12-13T00:00:00+07:00");

export async function generateMetadata(): Promise<Metadata> {
  const { tr } = await getTr();
  return {
    title: tr("Kebijakan Privasi", "Privacy Policy"),
    description: tr(
      "Data apa yang dikumpulkan Success IELTS, untuk apa, berapa lama disimpan, dan bagaimana mengatur atau menghapusnya sendiri.",
      "What data Success IELTS collects, why, how long it is kept, and how you can manage or delete it yourself.",
    ),
    alternates: { canonical: "/privasi" },
  };
}

export default async function PrivacyPage() {
  const session = await getSession();
  const { tr, locale } = await getTr();
  const q = (id: string, en: string) => <>&ldquo;{tr(id, en)}&rdquo;</>;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-border flex h-16 items-center justify-between border-b px-4 sm:px-6">
        <Logo />
        <Link
          href="/dashboard"
          className="text-brand-navy text-sm font-medium hover:underline"
        >
          {session?.user
            ? tr("Ke Dashboard", "Go to Dashboard")
            : tr("Mulai Belajar Gratis", "Start Learning for Free")}
        </Link>
      </header>

      <main className="page-container flex-1 space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        <div>
          <Badge variant="secondary" className="mb-3">
            {tr("Privasi", "Privacy")}
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight">
            {tr("Kebijakan Privasi", "Privacy Policy")}
          </h1>
          <p className="text-muted-foreground mt-2 text-sm">
            {tr("Terakhir diperbarui", "Last updated")}:{" "}
            <time dateTime="2026-12-13">
              {LAST_UPDATED.toLocaleDateString(intlLocale(locale), {
                day: "numeric",
                month: "long",
                year: "numeric",
                timeZone: "Asia/Jakarta",
              })}
            </time>
          </p>
          <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
            {tr(
              "Ringkasan jujur tentang data apa yang benar-benar dikumpulkan aplikasi ini, untuk apa, dan bagaimana Anda mengatur atau menghapusnya sendiri — bukan boilerplate hukum generik.",
              "An honest summary of what data this app actually collects, why, and how you can manage or delete it yourself — not generic legal boilerplate.",
            )}
          </p>
        </div>

        <Disclaimer />

        <Card>
          <CardHeader>
            <CardTitle>{tr("Data apa yang dikumpulkan", "What data is collected")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed">
            <p>
              <span className="font-medium">{tr("Data akun", "Account data")}</span> —{" "}
              {tr(
                "aplikasi ini bisa dipakai tanpa daftar atau login: pengunjung otomatis mendapat akun tamu anonim tanpa nama, email, atau password. Hanya akun staf (admin/guru) yang memakai email dan password (disimpan sebagai hash, tidak pernah dalam bentuk asli).",
                "this app can be used without signing up or logging in: visitors automatically get an anonymous guest account with no name, email, or password. Only staff accounts (admin/teacher) use an email and password (stored as a hash, never in plain text).",
              )}
            </p>
            <p>
              <span className="font-medium">{tr("Data belajar", "Learning data")}</span> —{" "}
              {tr(
                "jawaban latihan, submission Writing/Speaking, hasil diagnostic test, progress lesson, bookmark, catatan, dan hasil tryout. Data ini dipakai untuk menampilkan progress Anda sendiri, memberi penilaian otomatis, dan menyusun rencana belajar — tidak pernah dijual atau dibagikan ke pihak ketiga.",
                "practice answers, Writing/Speaking submissions, diagnostic test results, lesson progress, bookmarks, notes, and mock test results. This data is used to show your own progress, give automatic scoring, and build your study plan — it is never sold or shared with third parties.",
              )}
            </p>
            <p>
              <span className="font-medium">{tr("Analitik penggunaan", "Usage analytics")}</span> —{" "}
              {tr(
                "kunjungan halaman dicatat secara anonim: sebuah ID acak yang dibuat dan disimpan di localStorage browser Anda sendiri (bukan cookie lintas situs), ditautkan ke akun Anda hanya jika sedang login. Tidak ada alamat IP atau user agent yang disimpan, dan tidak ada script analitik pihak ketiga (Google Analytics, dsb.) di aplikasi ini. Pencatatan ini otomatis dilewati jika browser Anda mengirim header “Do Not Track”.",
                "page visits are recorded anonymously: a random ID created and stored in your own browser's localStorage (not a cross-site cookie), linked to your account only while you are signed in. No IP address or user agent is stored, and there are no third-party analytics scripts (Google Analytics, etc.) in this app. Recording is skipped automatically if your browser sends a “Do Not Track” header.",
              )}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              {tr(
                "Berapa lama disimpan, dan dengan siapa dibagikan",
                "How long it is kept, and who it is shared with",
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed">
            <p>
              {tr(
                "Data akun dan data belajar disimpan selama akun Anda aktif. Data analitik agregat (jumlah kunjungan per halaman) disimpan untuk memahami fitur mana yang benar-benar dipakai, demi perbaikan aplikasi — bukan untuk mengidentifikasi Anda secara pribadi.",
                "Account and learning data are kept for as long as your account is active. Aggregate analytics (visit counts per page) are kept to understand which features are actually used, to improve the app — not to identify you personally.",
              )}
            </p>
            <p>
              {tr(
                "Success IELTS tidak membagikan, menjual, atau menyewakan data Anda ke pihak ketiga mana pun untuk tujuan apa pun, termasuk iklan.",
                "Success IELTS does not share, sell, or rent your data to any third party for any purpose, including advertising.",
              )}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{tr("Cookie dan penyimpanan browser", "Cookies and browser storage")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed">
            <p>
              {tr(
                "Satu cookie sesi (wajib, menautkan perangkat ini ke akun tamu Anda agar progres tersimpan) dan satu cookie preferensi bahasa/tema. Tidak ada cookie pelacakan iklan atau pihak ketiga. ID analitik anonim disimpan di localStorage (bukan cookie) sehingga tidak pernah ikut terkirim ke situs lain.",
                "One session cookie (required; it links this device to your guest account so your progress is saved) and one language/theme preference cookie. No advertising-tracking or third-party cookies. The anonymous analytics ID is kept in localStorage (not a cookie), so it is never sent to other sites.",
              )}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{tr("Hak Anda atas data sendiri", "Your rights over your own data")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed">
            <p>
              {tr(
                "Semua pengaturan berikut dilakukan sendiri, langsung dari halaman",
                "You can do all of the following yourself, directly from the",
              )}{" "}
              <Link href="/profil" className="text-brand-navy underline underline-offset-2">
                {tr("Profil", "Profile")}
              </Link>{" "}
              {tr("— tidak perlu menghubungi siapa pun:", "page — no need to contact anyone:")}
            </p>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                {tr("Nonaktifkan analitik kapan saja lewat sakelar", "Turn analytics off at any time with the")}{" "}
                {q("Analitik penggunaan", "Usage analytics")}
                {tr(".", " switch.")}
              </li>
              <li>
                {tr(
                  "Nonaktifkan nama samaran di leaderboard lewat sakelar",
                  "Stop showing your alias on the leaderboard with the",
                )}{" "}
                {q("Ikut leaderboard", "Join leaderboard")}
                {tr(".", " switch.")}
              </li>
              <li>
                {tr("Hapus data secara permanen lewat tombol", "Permanently delete your data with the")}{" "}
                {q("Hapus Data Belajar", "Delete Learning Data")}{" "}
                {tr("(akun staf:", "(staff accounts:")} {q("Hapus Akun", "Delete Account")}
                {tr(")", ")")}{" "}
                {tr(
                  "— menghapus data akun dan data belajar Anda. Event analitik yang sudah tercatat dianonimkan (tautan ke akun Anda diputus), bukan ikut terhapus, supaya statistik agregat yang sudah ada tetap akurat untuk pengguna lain.",
                  "button — this deletes your account and learning data. Analytics events already recorded are anonymised (the link to your account is removed) rather than deleted, so existing aggregate statistics stay accurate for other users.",
                )}
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{tr("Pertanyaan atau permintaan", "Questions or requests")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed">
            <p>
              {tr(
                "Untuk pertanyaan tentang data Anda yang tidak bisa diselesaikan sendiri dari halaman Profil, hubungi administrator platform tempat Anda mendaftar (pengelola instance Success IELTS ini). Kami tidak meminta data pribadi tambahan untuk memproses permintaan tersebut.",
                "For questions about your data that you can't resolve yourself from the Profile page, contact the administrator of the platform you signed up on (the operator of this Success IELTS instance). We don't ask for any extra personal data to handle such requests.",
              )}
            </p>
          </CardContent>
        </Card>

        <Disclaimer />
      </main>

      <footer className="border-border text-muted-foreground border-t px-4 py-6 text-center text-xs sm:px-6">
        © {new Date().getFullYear()} Success IELTS ·{" "}
        <Link href="/info-ielts" className="underline underline-offset-2">
          Info IELTS
        </Link>
      </footer>
    </div>
  );
}
