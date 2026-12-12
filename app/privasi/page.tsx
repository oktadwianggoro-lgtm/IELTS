import Link from "next/link";
import type { Metadata } from "next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Disclaimer } from "@/components/disclaimer";
import { PageHeader, PageShell } from "@/components/layout/page-header";
import { SiteFrame } from "@/components/layout/site-frame";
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
  const { tr, locale } = await getTr();
  const q = (id: string, en: string) => <>&ldquo;{tr(id, en)}&rdquo;</>;

  return (
    <SiteFrame>
      <PageShell className="space-y-8">
        <PageHeader
          eyebrow={tr("Privasi", "Privacy")}
          title={tr("Kebijakan Privasi", "Privacy Policy")}
          description={tr(
            "Ringkasan jujur tentang data apa yang benar-benar dikumpulkan aplikasi ini, untuk apa, dan bagaimana Anda mengatur atau menghapusnya sendiri — bukan boilerplate hukum generik.",
            "An honest summary of what data this app actually collects, why, and how you can manage or delete it yourself — not generic legal boilerplate.",
          )}
        >
          <p className="text-muted-foreground text-sm">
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
        </PageHeader>

        <Disclaimer />

        <Card>
          <CardHeader>
            <CardTitle>{tr("Data apa yang dikumpulkan", "What data is collected")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed">
            <p>
              <span className="font-medium">{tr("Data akun", "Account data")}</span> —{" "}
              {tr(
                "nama, email, dan password (disimpan sebagai hash, tidak pernah dalam bentuk asli), untuk login dan identifikasi akun Anda.",
                "your name, email, and password (stored as a hash, never in plain text), used to sign in and identify your account.",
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
            <CardTitle>
              {tr("Cookie dan penyimpanan browser", "Cookies and browser storage")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed">
            <p>
              {tr(
                "Satu cookie sesi login (wajib, agar Anda tetap masuk) dan satu cookie preferensi bahasa/tema. Tidak ada cookie pelacakan iklan atau pihak ketiga. ID analitik anonim disimpan di localStorage (bukan cookie) sehingga tidak pernah ikut terkirim ke situs lain.",
                "One login session cookie (required to keep you signed in) and one language/theme preference cookie. No advertising-tracking or third-party cookies. The anonymous analytics ID is kept in localStorage (not a cookie), so it is never sent to other sites.",
              )}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              {tr("Hak Anda atas data sendiri", "Your rights over your own data")}
            </CardTitle>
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
                {tr(
                  "Nonaktifkan analitik kapan saja lewat sakelar",
                  "Turn analytics off at any time with the",
                )}{" "}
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
                {tr(
                  "Hapus akun secara permanen lewat tombol",
                  "Permanently delete your account with the",
                )}{" "}
                {q("Hapus Akun", "Delete Account")}{" "}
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
      </PageShell>
    </SiteFrame>
  );
}
