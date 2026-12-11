import Link from "next/link";
import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Disclaimer } from "@/components/disclaimer";
import { Logo } from "@/components/layout/logo";
import { BandCalculator } from "@/components/info-ielts/band-calculator";
import { getSession } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";

export const metadata: Metadata = {
  title: "Info IELTS",
  description:
    "Panduan independen tentang format IELTS Academic dan General Training, cara penilaian, kalkulator estimasi overall band, FAQ, dan glosarium istilah — dengan tautan ke sumber resmi.",
  alternates: { canonical: "/info-ielts" },
  openGraph: {
    title: "Info IELTS | Success IELTS",
    description:
      "Panduan independen tentang format IELTS, cara penilaian, dan kalkulator estimasi overall band.",
    type: "article",
  },
};

const SKILL_TILES = [
  {
    skill: "Listening",
    time: "~30 menit",
    items: "4 part · 40 soal",
    note: "Audio diputar sekali. Tes kertas: +10 menit memindahkan jawaban; tes komputer: ±2 menit memeriksa.",
    tone: "bg-brand-teal/5 border-brand-teal/30",
  },
  {
    skill: "Reading",
    time: "60 menit",
    items: "3 teks · 40 soal",
    note: "Tanpa waktu tambahan untuk memindahkan jawaban — kelola waktu ±20 menit per teks.",
    tone: "bg-brand-navy/5 border-brand-navy/30",
  },
  {
    skill: "Writing",
    time: "60 menit",
    items: "2 task",
    note: "Task 1 min. 150 kata (±20 menit), Task 2 min. 250 kata (±40 menit, bobot dua kali).",
    tone: "bg-brand-amber/10 border-brand-amber/40",
  },
  {
    skill: "Speaking",
    time: "11–14 menit",
    items: "3 part · tatap muka",
    note: "Part 1 topik sehari-hari, Part 2 cue card (1 menit persiapan), Part 3 diskusi.",
    tone: "bg-success/5 border-success/30",
  },
];

const FAQ_ITEMS = [
  {
    q: "Berapa lama hasil IELTS keluar?",
    a: "Bervariasi tergantung format dan lokasi tes — umumnya beberapa hari untuk tes berbasis komputer dan bisa lebih lama untuk tes berbasis kertas. Jadwal pastinya berubah dari waktu ke waktu, jadi selalu cek pusat tes atau situs resmi Anda untuk tanggal yang berlaku saat ini.",
  },
  {
    q: "Apakah skor di Grammar Practice/Diagnostic aplikasi ini sama dengan skor resmi IELTS?",
    a: "Tidak. Grammar Practice dan Diagnostic Test di Success IELTS adalah alat bantu belajar internal, bukan section resmi IELTS, dan tidak boleh dianggap setara dengan overall band resmi.",
  },
  {
    q: "Apakah feedback Writing/Speaking otomatis di aplikasi ini setara dengan penilaian examiner resmi?",
    a: "Tidak. Fitur self-assessment dan contoh jawaban di Writing Lab/Speaking Lab adalah alat refleksi untuk belajar, bukan skor atau keputusan resmi IELTS.",
  },
  {
    q: "Apa beda IELTS Academic dan General Training?",
    a: "Keduanya berbagi section Listening dan Speaking yang sama. Reading sama-sama 40 soal dalam 60 menit di kedua versi, tapi teksnya berbeda — Academic memakai teks bergaya akademik, General Training memakai teks sehari-hari seperti pengumuman kerja atau surat. Writing Task 1 berbeda (Academic: mendeskripsikan data visual; General Training: menulis surat), sementara Task 2 (esai) strukturnya mirip. Academic umumnya untuk pendaftaran universitas, General Training umumnya untuk migrasi/kerja dan biasanya tidak diterima untuk pendaftaran universitas.",
  },
  {
    q: "Berapa kali saya boleh mengambil tes IELTS?",
    a: "Pada umumnya tidak ada batas jumlah percobaan, tapi kebijakan bisa berbeda per pusat tes dan negara. Cek situs resmi atau pusat tes Anda untuk aturan yang berlaku.",
  },
];

const GLOSSARY_ITEMS = [
  {
    term: "Band Score",
    def: "Skala 0–9 yang mengukur kemampuan bahasa Inggris, per skill maupun secara keseluruhan.",
  },
  {
    term: "Task Response / Task Achievement",
    def: "Seberapa lengkap dan relevan jawaban Writing Anda menjawab instruksi soal.",
  },
  {
    term: "Coherence and Cohesion",
    def: "Seberapa runtut dan saling terhubung ide-ide dalam tulisan atau jawaban lisan Anda.",
  },
  { term: "Lexical Resource", def: "Variasi dan ketepatan kosakata yang digunakan." },
  {
    term: "Grammatical Range and Accuracy",
    def: "Variasi struktur kalimat serta ketepatan tata bahasa yang digunakan.",
  },
  {
    term: "Fluency and Coherence",
    def: "Kriteria Speaking: kelancaran berbicara tanpa jeda berlebihan, dengan ide yang tersusun jelas.",
  },
  {
    term: "Pronunciation",
    def: "Kriteria Speaking: kejelasan pelafalan yang mudah dipahami pendengar.",
  },
  {
    term: "Computer-delivered vs Paper-based",
    def: "Dua format pelaksanaan tes yang tersedia tergantung lokasi dan pusat tes Anda.",
  },
];

export default async function InfoIeltsPage() {
  const session = await getSession();
  const resources = await prisma.officialResource.findMany({ orderBy: { category: "asc" } });

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_ITEMS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };

  return (
    <div className="flex min-h-screen flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <header className="border-border bg-background/80 sticky top-0 z-20 border-b backdrop-blur">
        <div className="page-container flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
          <Logo />
          <Link
            href={session?.user ? "/dashboard" : "/register"}
            className="bg-brand-navy text-brand-navy-foreground rounded-lg px-4 py-2 text-sm font-semibold transition-opacity hover:opacity-90"
          >
            {session?.user ? "Ke Dashboard" : "Mulai Belajar Gratis"}
          </Link>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-linear-to-br from-[#1e3a6b] to-[#0b756c] text-white">
          <div className="page-container px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
            <Badge className="mb-4 bg-white/15 text-white hover:bg-white/20">Info IELTS</Badge>
            <h1 className="max-w-4xl text-4xl font-bold tracking-tight text-balance sm:text-5xl">
              Panduan IELTS Independen
            </h1>
            <p className="mt-4 max-w-3xl text-lg leading-relaxed text-white/90">
              Ringkasan format, penilaian, dan istilah IELTS yang diparafrasekan dari sumber resmi
              untuk membantu Anda bersiap — bukan pengganti situs resmi IELTS.
            </p>
            <nav aria-label="Isi halaman" className="mt-8 flex flex-wrap gap-2">
              {[
                ["#format", "Format & durasi"],
                ["#versi", "Academic vs GT"],
                ["#penilaian", "Cara penilaian"],
                ["#kalkulator", "Kalkulator band"],
                ["#faq", "FAQ"],
                ["#glosarium", "Glosarium"],
                ["#tautan", "Tautan resmi"],
              ].map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  className="rounded-full bg-white/15 px-3.5 py-1.5 text-sm font-medium transition-colors hover:bg-white/25"
                >
                  {label}
                </a>
              ))}
            </nav>
          </div>
        </section>

        <div className="page-container space-y-10 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <Disclaimer />

          {/* Format tiles */}
          <section id="format" aria-labelledby="format-h" className="scroll-mt-24 space-y-4">
            <h2 id="format-h" className="text-2xl font-semibold tracking-tight">
              Format dan Durasi Tes
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {SKILL_TILES.map((t) => (
                <div key={t.skill} className={`rounded-2xl border p-5 ${t.tone}`}>
                  <p className="text-sm font-semibold tracking-wide uppercase opacity-80">
                    {t.skill}
                  </p>
                  <p className="mt-2 text-3xl font-bold">{t.time}</p>
                  <p className="mt-1 font-medium">{t.items}</p>
                  <p className="text-muted-foreground mt-3 text-sm leading-relaxed">{t.note}</p>
                </div>
              ))}
            </div>
            <p className="text-muted-foreground prose-measure leading-relaxed">
              Total sekitar 2 jam 45 menit. Listening, Reading, dan Writing dikerjakan berurutan di
              hari yang sama tanpa jeda; Speaking bisa di hari yang sama atau dijadwalkan dalam
              rentang ±7 hari, tergantung pusat tes.
            </p>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card id="versi" className="scroll-mt-24">
              <CardHeader>
                <CardTitle className="text-xl">IELTS Academic vs General Training</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 leading-relaxed">
                <p>
                  Kedua versi IELTS berbagi bagian Listening dan Speaking yang identik. Reading
                  sama-sama berisi 40 soal dalam 60 menit, tetapi jenis teksnya berbeda: Academic
                  memakai teks bergaya akademik (artikel, laporan penelitian), sementara General
                  Training memakai teks sehari-hari seperti pengumuman kerja, iklan, atau surat
                  resmi.
                </p>
                <p>
                  Writing punya dua task di kedua versi. Task 1 berbeda: Academic meminta Anda
                  mendeskripsikan data visual (grafik, tabel, diagram/proses, atau peta), sedangkan
                  General Training meminta Anda menulis surat. Task 2 (esai) bentuknya serupa, meski
                  topik General Training cenderung lebih umum.
                </p>
                <p>
                  Secara umum, Academic ditujukan untuk pendaftaran universitas atau registrasi
                  profesional, sedangkan General Training untuk migrasi, pekerjaan, atau pendidikan
                  non-universitas — dan biasanya tidak diterima untuk pendaftaran universitas.
                </p>
              </CardContent>
            </Card>

            <Card id="penilaian" className="scroll-mt-24">
              <CardHeader>
                <CardTitle className="text-xl">Cara Penilaian</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 leading-relaxed">
                <p>
                  Setiap skill dinilai pada skala 0–9. Listening dan Reading dinilai dari jumlah
                  jawaban benar (raw score) yang dikonversi ke band — konversi ini bisa sedikit
                  berbeda antar versi tes, jadi aplikasi ini membaca tabel konversi yang
                  diverifikasi dan diberi tanggal, bukan angka tetap.
                </p>
                <p>
                  Writing dinilai dari empat kriteria berbobot sama: Task Achievement/Response,
                  Coherence and Cohesion, Lexical Resource, dan Grammatical Range and Accuracy —
                  Task 2 berbobot dua kali Task 1. Speaking dinilai dari Fluency and Coherence,
                  Lexical Resource, Grammatical Range and Accuracy, dan Pronunciation.
                </p>
                <p>
                  Overall band adalah rata-rata keempat skill, dibulatkan ke half band terdekat:
                  rata-rata berakhiran .25 naik ke .5, dan .75 naik ke band bulat berikutnya.
                </p>
              </CardContent>
            </Card>
          </div>

          <Card id="kalkulator" className="scroll-mt-24">
            <CardHeader>
              <CardTitle className="text-xl">Kalkulator Estimasi Overall Band</CardTitle>
            </CardHeader>
            <CardContent>
              <BandCalculator />
            </CardContent>
          </Card>

          <section id="faq" aria-labelledby="faq-h" className="scroll-mt-24 space-y-4">
            <h2 id="faq-h" className="text-2xl font-semibold tracking-tight">
              Pertanyaan yang Sering Diajukan
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              {FAQ_ITEMS.map((item) => (
                <details
                  key={item.q}
                  className="group bg-card rounded-xl border p-5 open:shadow-sm"
                  open
                >
                  <summary className="cursor-pointer list-none font-semibold">
                    <span className="flex items-start justify-between gap-3">
                      {item.q}
                      <span
                        aria-hidden
                        className="text-muted-foreground transition-transform group-open:rotate-45"
                      >
                        +
                      </span>
                    </span>
                  </summary>
                  <p className="text-muted-foreground mt-3 leading-relaxed">{item.a}</p>
                </details>
              ))}
            </div>
          </section>

          <section id="glosarium" aria-labelledby="glosarium-h" className="scroll-mt-24 space-y-4">
            <h2 id="glosarium-h" className="text-2xl font-semibold tracking-tight">
              Glosarium
            </h2>
            <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {GLOSSARY_ITEMS.map((item) => (
                <div key={item.term} className="bg-card rounded-xl border p-4">
                  <dt className="text-brand-navy font-semibold">{item.term}</dt>
                  <dd className="text-muted-foreground mt-1 text-sm leading-relaxed">{item.def}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section id="tautan" aria-labelledby="tautan-h" className="scroll-mt-24 space-y-4">
            <h2 id="tautan-h" className="text-2xl font-semibold tracking-tight">
              Tautan Resmi
            </h2>
            <ol className="grid list-[lower-alpha] gap-3 pl-6 sm:grid-cols-2 xl:grid-cols-3">
              {resources.map((r) => (
                <li key={r.id} className="marker:text-muted-foreground pl-1">
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-link-accent font-medium underline-offset-2 hover:underline"
                  >
                    {r.label}
                  </a>
                  <p className="text-muted-foreground text-xs">
                    Diverifikasi {r.verifiedAt.toLocaleDateString("id-ID")}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          <Disclaimer />
        </div>
      </main>

      <footer className="border-border text-muted-foreground border-t px-4 py-6 text-center text-sm sm:px-6">
        © {new Date().getFullYear()} Success IELTS ·{" "}
        <Link href="/privasi" className="underline underline-offset-2">
          Kebijakan Privasi
        </Link>
      </footer>
    </div>
  );
}
