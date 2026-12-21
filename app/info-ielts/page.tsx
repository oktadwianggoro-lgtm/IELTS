import Link from "next/link";
import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Disclaimer } from "@/components/disclaimer";
import { Logo } from "@/components/layout/logo";
import { BandCalculator } from "@/components/info-ielts/band-calculator";
import { getSession } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { getTr } from "@/lib/i18n/get-tr";
import { intlLocale, type Tr } from "@/lib/i18n/tr";

export async function generateMetadata(): Promise<Metadata> {
  const { tr } = await getTr();
  return {
    title: "Info IELTS",
    description: tr(
      "Panduan independen tentang format IELTS Academic dan General Training, cara penilaian, kalkulator estimasi overall band, FAQ, dan glosarium istilah — dengan tautan ke sumber resmi.",
      "An independent guide to the IELTS Academic and General Training format, how it is scored, an overall band estimate calculator, FAQ, and a glossary — with links to official sources.",
    ),
    alternates: { canonical: "/info-ielts" },
    openGraph: {
      title: "Info IELTS | Success IELTS",
      description: tr(
        "Panduan independen tentang format IELTS, cara penilaian, dan kalkulator estimasi overall band.",
        "An independent guide to the IELTS format, scoring, and an overall band estimate calculator.",
      ),
      type: "article",
    },
  };
}

function skillTiles(tr: Tr) {
  return [
    {
      skill: "Listening",
      time: tr("~30 menit", "~30 minutes"),
      items: tr("4 part · 40 soal", "4 parts · 40 questions"),
      note: tr(
        "Audio diputar sekali. Tes kertas: +10 menit memindahkan jawaban; tes komputer: ±2 menit memeriksa.",
        "Each recording is played once. Paper test: +10 minutes to transfer answers; computer test: about 2 minutes to check.",
      ),
      tone: "bg-brand-teal/5 border-brand-teal/30",
    },
    {
      skill: "Reading",
      time: tr("60 menit", "60 minutes"),
      items: tr("3 bagian · 40 soal", "3 sections · 40 questions"),
      note: tr(
        "Academic: 3 teks panjang. General Training: Section 1 berisi 2–3 teks pendek, Section 2 dua teks, Section 3 satu teks panjang. Tanpa waktu tambahan untuk memindahkan jawaban — kelola waktu ±20 menit per bagian.",
        "Academic: 3 long texts. General Training: Section 1 has 2–3 short texts, Section 2 two texts, Section 3 one long text. No extra time to transfer answers — allow about 20 minutes per section.",
      ),
      tone: "bg-brand-navy/5 border-brand-navy/30",
    },
    {
      skill: "Writing",
      time: tr("60 menit", "60 minutes"),
      items: "2 task",
      note: tr(
        "Task 1 min. 150 kata (±20 menit), Task 2 min. 250 kata (±40 menit, bobot dua kali).",
        "Task 1 at least 150 words (about 20 minutes), Task 2 at least 250 words (about 40 minutes, worth twice as much).",
      ),
      tone: "bg-brand-amber/10 border-brand-amber/40",
    },
    {
      skill: "Speaking",
      time: tr("11–14 menit", "11–14 minutes"),
      items: tr("3 part · dengan examiner", "3 parts · with an examiner"),
      note: tr(
        "Wawancara langsung dengan examiner — tatap muka, atau di sebagian pusat tes lewat video call. Part 1 topik sehari-hari, Part 2 cue card (1 menit persiapan, bicara 1–2 menit), Part 3 diskusi.",
        "A live interview with an examiner — face to face, or by video call at some test centres. Part 1 everyday topics, Part 2 cue card (1 minute to prepare, speak for 1–2 minutes), Part 3 discussion.",
      ),
      tone: "bg-success/5 border-success/30",
    },
  ];
}

function faqItems(tr: Tr) {
  return [
    {
      q: tr("Berapa lama hasil IELTS keluar?", "How long do IELTS results take?"),
      a: tr(
        "Bervariasi tergantung format dan lokasi tes — umumnya beberapa hari untuk tes berbasis komputer dan bisa lebih lama untuk tes berbasis kertas. Jadwal pastinya berubah dari waktu ke waktu, jadi selalu cek pusat tes atau situs resmi Anda untuk tanggal yang berlaku saat ini.",
        "It varies by test format and location — usually a few days for computer-delivered tests and longer for paper-based tests. Exact timelines change over time, so always check your test centre or the official website for current dates.",
      ),
    },
    {
      q: tr(
        "Apakah skor di Grammar Practice/Diagnostic aplikasi ini sama dengan skor resmi IELTS?",
        "Are the Grammar Practice/Diagnostic scores in this app the same as official IELTS scores?",
      ),
      a: tr(
        "Tidak. Grammar Practice dan Diagnostic Test di Success IELTS adalah alat bantu belajar internal, bukan section resmi IELTS, dan tidak boleh dianggap setara dengan overall band resmi.",
        "No. Grammar Practice and the Diagnostic Test in Success IELTS are internal learning tools, not official IELTS sections, and must not be treated as equivalent to an official overall band.",
      ),
    },
    {
      q: tr(
        "Apakah feedback Writing/Speaking otomatis di aplikasi ini setara dengan penilaian examiner resmi?",
        "Is the automatic Writing/Speaking feedback in this app equivalent to an official examiner's assessment?",
      ),
      a: tr(
        "Tidak. Fitur self-assessment dan contoh jawaban di Writing Lab/Speaking Lab adalah alat refleksi untuk belajar, bukan skor atau keputusan resmi IELTS.",
        "No. The self-assessment and sample answers in Writing Lab/Speaking Lab are reflection tools for learning, not official IELTS scores or decisions.",
      ),
    },
    {
      q: tr(
        "Apa beda IELTS Academic dan General Training?",
        "What is the difference between IELTS Academic and General Training?",
      ),
      a: tr(
        "Keduanya berbagi section Listening dan Speaking yang sama. Reading sama-sama 40 soal dalam 60 menit di kedua versi, tapi teksnya berbeda — Academic memakai teks bergaya akademik, General Training memakai teks sehari-hari seperti pengumuman kerja atau surat. Writing Task 1 berbeda (Academic: mendeskripsikan data visual; General Training: menulis surat), sementara Task 2 (esai) strukturnya mirip. Academic umumnya untuk pendaftaran universitas, General Training umumnya untuk migrasi/kerja dan biasanya tidak diterima untuk pendaftaran universitas.",
        "Both share the same Listening and Speaking sections. Reading is 40 questions in 60 minutes in both versions, but the texts differ — Academic uses academic-style texts, General Training uses everyday texts such as workplace notices or letters. Writing Task 1 differs (Academic: describe visual data; General Training: write a letter), while Task 2 (essay) has a similar structure. Academic is generally for university admission; General Training is generally for migration/work and is usually not accepted for university admission.",
      ),
    },
    {
      q: tr(
        "Berapa kali saya boleh mengambil tes IELTS?",
        "How many times can I take the IELTS test?",
      ),
      a: tr(
        "Pada umumnya tidak ada batas jumlah percobaan, tapi kebijakan bisa berbeda per pusat tes dan negara. Cek situs resmi atau pusat tes Anda untuk aturan yang berlaku.",
        "There is generally no limit on the number of attempts, but policies can differ by test centre and country. Check the official website or your test centre for the current rules.",
      ),
    },
  ];
}

function glossaryItems(tr: Tr) {
  return [
    {
      term: "Band Score",
      def: tr(
        "Skala 0–9 yang mengukur kemampuan bahasa Inggris, per skill maupun secara keseluruhan.",
        "A 0–9 scale measuring English ability, for each skill and overall.",
      ),
    },
    {
      term: "Task Response / Task Achievement",
      def: tr(
        "Seberapa lengkap dan relevan jawaban Writing Anda menjawab instruksi soal.",
        "How fully and relevantly your Writing answer addresses the task instructions.",
      ),
    },
    {
      term: "Coherence and Cohesion",
      def: tr(
        "Kriteria Writing: seberapa runtut dan saling terhubung ide-ide dalam tulisan Anda.",
        "Writing criterion: how logically organised and well linked the ideas in your writing are.",
      ),
    },
    {
      term: "Lexical Resource",
      def: tr(
        "Variasi dan ketepatan kosakata yang digunakan.",
        "The range and accuracy of the vocabulary you use.",
      ),
    },
    {
      term: "Grammatical Range and Accuracy",
      def: tr(
        "Variasi struktur kalimat serta ketepatan tata bahasa yang digunakan.",
        "The variety of sentence structures and the accuracy of your grammar.",
      ),
    },
    {
      term: "Fluency and Coherence",
      def: tr(
        "Kriteria Speaking: kelancaran berbicara tanpa jeda berlebihan, dengan ide yang tersusun jelas.",
        "Speaking criterion: speaking smoothly without excessive hesitation, with clearly organised ideas.",
      ),
    },
    {
      term: "Pronunciation",
      def: tr(
        "Kriteria Speaking: kejelasan pelafalan yang mudah dipahami pendengar.",
        "Speaking criterion: clear pronunciation that is easy for the listener to understand.",
      ),
    },
    {
      term: "Computer-delivered vs Paper-based",
      def: tr(
        "Dua format pelaksanaan tes yang tersedia tergantung lokasi dan pusat tes Anda.",
        "The two test delivery formats, available depending on your location and test centre.",
      ),
    },
  ];
}

export default async function InfoIeltsPage() {
  const session = await getSession();
  const { tr, locale } = await getTr();
  const SKILL_TILES = skillTiles(tr);
  const FAQ_ITEMS = faqItems(tr);
  const GLOSSARY_ITEMS = glossaryItems(tr);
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
            href="/dashboard"
            className="bg-brand-navy text-brand-navy-foreground rounded-lg px-4 py-2 text-sm font-semibold transition-opacity hover:opacity-90"
          >
            {session?.user
              ? tr("Ke Dashboard", "Go to Dashboard")
              : tr("Mulai Belajar Gratis", "Start Learning for Free")}
          </Link>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-linear-to-br from-[#1e3a6b] to-[#0b756c] text-white">
          <div className="page-container px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
            <Badge className="mb-4 bg-white/15 text-white hover:bg-white/20">Info IELTS</Badge>
            <h1 className="max-w-4xl text-4xl font-bold tracking-tight text-balance sm:text-5xl">
              {tr("Panduan IELTS Independen", "Independent IELTS Guide")}
            </h1>
            <p className="mt-4 max-w-3xl text-lg leading-relaxed text-white/90">
              {tr(
                "Ringkasan format, penilaian, dan istilah IELTS yang diparafrasekan dari sumber resmi untuk membantu Anda bersiap — bukan pengganti situs resmi IELTS.",
                "A summary of the IELTS format, scoring, and terminology, paraphrased from official sources to help you prepare — not a replacement for the official IELTS website.",
              )}
            </p>
            <nav aria-label={tr("Isi halaman", "On this page")} className="mt-8 flex flex-wrap gap-2">
              {[
                ["#format", tr("Format & durasi", "Format & timing")],
                ["#versi", "Academic vs GT"],
                ["#penilaian", tr("Cara penilaian", "How it's scored")],
                ["#kalkulator", tr("Kalkulator band", "Band calculator")],
                ["#faq", "FAQ"],
                ["#glosarium", tr("Glosarium", "Glossary")],
                ["#tautan", tr("Tautan resmi", "Official links")],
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
              {tr("Format dan Durasi Tes", "Test Format and Timing")}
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
              {tr(
                "Total sekitar 2 jam 45 menit. Listening, Reading, dan Writing dikerjakan berurutan di hari yang sama tanpa jeda; Speaking bisa di hari yang sama atau dijadwalkan dalam rentang ±7 hari, tergantung pusat tes.",
                "About 2 hours 45 minutes in total. Listening, Reading, and Writing are taken one after another on the same day with no breaks; Speaking may be on the same day or scheduled within about 7 days, depending on the test centre.",
              )}
            </p>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card id="versi" className="scroll-mt-24">
              <CardHeader>
                <CardTitle className="text-xl">IELTS Academic vs General Training</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 leading-relaxed">
                <p>
                  {tr(
                    "Kedua versi IELTS berbagi bagian Listening dan Speaking yang identik. Reading sama-sama berisi 40 soal dalam 60 menit, tetapi jenis teksnya berbeda: Academic memakai tiga teks panjang bergaya akademik (artikel, laporan penelitian), sementara General Training memakai teks sehari-hari dan dunia kerja seperti pengumuman, iklan, panduan kerja, atau surat resmi — Section 1 biasanya berisi 2–3 teks pendek, Section 2 dua teks, dan Section 3 satu teks yang lebih panjang.",
                    "Both versions of IELTS share identical Listening and Speaking sections. Reading has 40 questions in 60 minutes in both, but the texts differ: Academic uses three long academic-style texts (articles, research reports), while General Training uses everyday and workplace texts such as notices, advertisements, workplace guidelines, or formal letters — Section 1 usually has 2–3 short texts, Section 2 two texts, and Section 3 one longer text.",
                  )}
                </p>
                <p>
                  {tr(
                    "Writing punya dua task di kedua versi. Task 1 berbeda: Academic meminta Anda mendeskripsikan data visual (grafik, tabel, diagram/proses, atau peta), sedangkan General Training meminta Anda menulis surat. Task 2 (esai) bentuknya serupa, meski topik General Training cenderung lebih umum.",
                    "Writing has two tasks in both versions. Task 1 differs: Academic asks you to describe visual data (a graph, table, diagram/process, or map), while General Training asks you to write a letter. Task 2 (essay) is similar, although General Training topics tend to be more general.",
                  )}
                </p>
                <p>
                  {tr(
                    "Secara umum, Academic ditujukan untuk pendaftaran universitas atau registrasi profesional, sedangkan General Training untuk migrasi, pekerjaan, atau pendidikan non-universitas — dan biasanya tidak diterima untuk pendaftaran universitas.",
                    "In general, Academic is for university admission or professional registration, while General Training is for migration, work, or non-university study — and is usually not accepted for university admission.",
                  )}
                </p>
              </CardContent>
            </Card>

            <Card id="penilaian" className="scroll-mt-24">
              <CardHeader>
                <CardTitle className="text-xl">{tr("Cara Penilaian", "How IELTS Is Scored")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 leading-relaxed">
                <p>
                  {tr(
                    "Setiap skill dinilai pada skala 0–9. Listening dan Reading dinilai dari jumlah jawaban benar (raw score) yang dikonversi ke band — konversi ini bisa sedikit berbeda antar versi tes, jadi aplikasi ini membaca tabel konversi yang diverifikasi dan diberi tanggal, bukan angka tetap.",
                    "Each skill is scored on a 0–9 scale. Listening and Reading are scored from the number of correct answers (raw score), converted to a band — the conversion can vary slightly between test versions, so this app reads a verified, dated conversion table rather than fixed numbers.",
                  )}
                </p>
                <p>
                  {tr(
                    "Writing dinilai dari empat kriteria berbobot sama: Task Achievement/Response, Coherence and Cohesion, Lexical Resource, dan Grammatical Range and Accuracy — Task 2 berbobot dua kali Task 1. Speaking dinilai dari Fluency and Coherence, Lexical Resource, Grammatical Range and Accuracy, dan Pronunciation.",
                    "Writing is assessed on four equally weighted criteria: Task Achievement/Response, Coherence and Cohesion, Lexical Resource, and Grammatical Range and Accuracy — Task 2 counts twice as much as Task 1. Speaking is assessed on Fluency and Coherence, Lexical Resource, Grammatical Range and Accuracy, and Pronunciation.",
                  )}
                </p>
                <p>
                  {tr(
                    "Overall band adalah rata-rata keempat skill, dibulatkan ke half band terdekat: rata-rata berakhiran .25 naik ke .5, dan .75 naik ke band bulat berikutnya.",
                    "The overall band is the average of the four skills, rounded to the nearest half band: an average ending in .25 rounds up to .5, and .75 rounds up to the next whole band.",
                  )}
                </p>
              </CardContent>
            </Card>
          </div>

          <p className="leading-relaxed">
            <Link href="/skor-ielts" className="text-link-accent font-medium underline">
              {tr(
                "Penjelasan lengkap skor IELTS: arti band 0–9, tabel jumlah benar, dan contoh jawaban Band 5–9",
                "IELTS band scores explained: what bands 0–9 mean, raw score tables and Band 5–9 sample answers",
              )}
            </Link>
          </p>

          <Card id="kalkulator" className="scroll-mt-24">
            <CardHeader>
              <CardTitle className="text-xl">
                {tr("Kalkulator Estimasi Overall Band", "Overall Band Estimate Calculator")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <BandCalculator />
            </CardContent>
          </Card>

          <section id="faq" aria-labelledby="faq-h" className="scroll-mt-24 space-y-4">
            <h2 id="faq-h" className="text-2xl font-semibold tracking-tight">
              {tr("Pertanyaan yang Sering Diajukan", "Frequently Asked Questions")}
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
              {tr("Glosarium", "Glossary")}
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
              {tr("Tautan Resmi", "Official Links")}
            </h2>
            {resources.length === 0 ? (
              <p className="text-muted-foreground bg-card rounded-xl border p-4 text-sm">
                {tr(
                  "Daftar tautan resmi belum tersedia. Sementara itu, kunjungi situs resmi IELTS (ielts.org) atau pusat tes resmi di kota Anda.",
                  "The list of official links isn't available yet. In the meantime, visit the official IELTS website (ielts.org) or an official test centre in your city.",
                )}
              </p>
            ) : null}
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
                    {tr("Diverifikasi", "Verified")}{" "}
                    {r.verifiedAt.toLocaleDateString(intlLocale(locale))}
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
          {tr("Kebijakan Privasi", "Privacy Policy")}
        </Link>
      </footer>
    </div>
  );
}
