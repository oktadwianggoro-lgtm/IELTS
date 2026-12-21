import type { Metadata } from "next";
import Link from "next/link";
import { Disclaimer } from "@/components/disclaimer";
import { BandCalculator } from "@/components/info-ielts/band-calculator";
import { BandExamples } from "@/components/info-ielts/band-examples";
import { Logo } from "@/components/layout/logo";
import { Card, CardContent } from "@/components/ui/card";
import { prisma } from "@/lib/db";
import { getTr } from "@/lib/i18n/get-tr";
import {
  DESCRIBED_BANDS,
  SPEAKING_DESCRIPTORS,
  WRITING_DESCRIPTORS,
  type Bilingual,
} from "@/lib/scoring/band-descriptors";
import { BAND_EXAMPLES, BAND_SCALE } from "@/lib/scoring/band-examples";

export async function generateMetadata(): Promise<Metadata> {
  const { tr } = await getTr();
  return {
    title: tr("Skor IELTS: arti band dan cara menghitungnya", "IELTS band scores explained"),
    description: tr(
      "Arti band 0–9, tabel jumlah jawaban benar untuk Listening dan Reading, kriteria Writing dan Speaking, contoh Band 5–9, dan kalkulator overall band.",
      "What bands 0–9 mean, raw score tables for Listening and Reading, Writing and Speaking criteria, Band 5–9 samples, and an overall band calculator.",
    ),
    alternates: { canonical: "/skor-ielts" },
  };
}

const OFFICIAL = "https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail";

type Row = { minRaw: number; maxRaw: number; band: number };
function RawTable({ caption, rows, head }: { caption: string; rows: Row[]; head: string }) {
  return (
    <table className="w-full text-sm">
      <caption className="mb-2 text-left font-semibold">{caption}</caption>
      <thead>
        <tr className="border-border text-muted-foreground border-b text-left">
          <th scope="col" className="py-1.5 font-medium">
            {head}
          </th>
          <th scope="col" className="py-1.5 text-right font-medium">
            Band
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.band} className="border-border border-b last:border-0">
            <td className="py-1.5 tabular-nums">
              {r.minRaw === r.maxRaw ? r.minRaw : `${r.minRaw}–${r.maxRaw}`}
            </td>
            <td className="py-1.5 text-right font-semibold tabular-nums">{r.band.toFixed(1)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default async function SkorIeltsPage() {
  const { tr } = await getTr();
  const t = (b: Bilingual) => tr(b.id, b.en);
  const rows = await prisma.bandConversionTable.findMany({
    where: { active: true },
    orderBy: { minRaw: "desc" },
  });
  const pick = (section: string, examType: string) =>
    rows.filter((r) => r.section === section && r.examType === examType);
  const sources = [...new Set(rows.map((r) => r.sourceUrl))];

  const descriptorTable = (
    label: string,
    table: Record<string, Record<number, Bilingual>>,
    names: [string, string][],
  ) => (
    <div
      className="overflow-x-auto rounded-xl border"
      tabIndex={0}
      role="region"
      aria-label={label}
    >
      <table className="w-full min-w-[56rem] text-left text-sm">
        <caption className="sr-only">{label}</caption>
        <thead className="bg-muted/60">
          <tr>
            <th scope="col" className="p-3">
              Band
            </th>
            {names.map(([k, n]) => (
              <th key={k} scope="col" className="p-3">
                {n}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DESCRIBED_BANDS.map((b) => (
            <tr key={b} className="border-border border-t align-top">
              <th scope="row" className="p-3 text-lg tabular-nums">
                {b}
              </th>
              {names.map(([k]) => (
                <td key={k} className="p-3 leading-relaxed">
                  {t(table[k][b])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const head = "scroll-mt-24 text-2xl font-semibold tracking-tight";
  const [task1, task2, speaking] = BAND_EXAMPLES;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-border bg-background/95 sticky top-0 z-20 border-b backdrop-blur">
        <div className="page-container flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
          <Logo />
          <Link
            href="/dashboard"
            className="bg-brand-navy text-brand-navy-foreground rounded-lg px-4 py-2 text-sm font-semibold"
          >
            {tr("Ke Beranda", "Go to Home")}
          </Link>
        </div>
      </header>
      <main className="page-container w-full flex-1 space-y-12 px-4 py-10 sm:px-6 lg:px-8">
        <div className="max-w-3xl space-y-3">
          <h1 className="text-4xl font-bold tracking-tight">
            {tr("Skor IELTS, dijelaskan", "IELTS band scores explained")}
          </h1>
          <p className="text-lg leading-relaxed">
            {tr(
              "Setiap skill dinilai 0–9, boleh setengah band. Skor akhir adalah rata-rata keempat skill yang dibulatkan ke 0,5 terdekat.",
              "Each skill is scored 0–9, including half bands. The final score is the average of the four skills, rounded to the nearest half band.",
            )}
          </p>
          <nav aria-label={tr("Isi halaman", "On this page")} className="flex flex-wrap gap-x-5 gap-y-2">
            {[
              ["#arti", tr("Arti band", "Band meanings")],
              ["#mentah", "Listening & Reading"],
              ["#writing", "Writing"],
              ["#speaking", "Speaking"],
              ["#overall", tr("Overall & kalkulator", "Overall & calculator")],
              ["#jenis-skor", tr("Jenis skor di aplikasi", "Scores in this app")],
            ].map(([href, label]) => (
              <a key={href} href={href} className="text-link-accent underline underline-offset-4">
                {label}
              </a>
            ))}
          </nav>
        </div>

        <section className="space-y-4">
          <h2 id="arti" className={head}>
            {tr("Arti band 0–9", "What bands 0–9 mean")}
          </h2>
          <dl className="divide-border divide-y rounded-xl border">
            {BAND_SCALE.map((b) => (
              <div key={b.band} className="grid gap-1 p-4 sm:grid-cols-[3rem_13rem_1fr] sm:gap-4">
                <dt className="contents">
                  <span className="text-brand-navy text-2xl leading-7 font-bold tabular-nums">
                    {b.band}
                  </span>
                  <span className="font-semibold">{b.name}</span>
                </dt>
                <dd className="text-muted-foreground">{t(b.ability)}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="space-y-4">
          <h2 id="mentah" className={head}>
            {tr("Listening dan Reading: jumlah benar menjadi band", "Listening and Reading: correct answers to band")}
          </h2>
          <p className="max-w-3xl leading-relaxed">
            {tr(
              "Ada 40 soal; tiap jawaban benar bernilai 1 dan jawaban salah tidak mengurangi nilai. Batas pastinya sedikit berbeda antarversi tes, jadi tabel ini perkiraan.",
              "There are 40 questions; each correct answer is worth 1 mark and wrong answers cost nothing. Exact boundaries vary slightly between test versions, so these tables are estimates.",
            )}
          </p>
          <div className="grid gap-8 md:grid-cols-3">
            <RawTable
              caption={tr("Listening (Academic & General)", "Listening (Academic & General)")}
              head={tr("Benar", "Correct")}
              rows={pick("LISTENING", "ACADEMIC")}
            />
            <RawTable
              caption="Academic Reading"
              head={tr("Benar", "Correct")}
              rows={pick("READING", "ACADEMIC")}
            />
            <RawTable
              caption="General Training Reading"
              head={tr("Benar", "Correct")}
              rows={pick("READING", "GENERAL_TRAINING")}
            />
          </div>
          <div className="text-muted-foreground max-w-3xl space-y-2 text-sm leading-relaxed">
            <p>
              {tr(
                "ielts.org hanya menerbitkan rata-rata jumlah benar: Listening band 5/6/7/8 = 16/23/30/35; Academic Reading = 15/23/30/35; General Training Reading band 4/5/6/7 = 15/23/30/35. Tabel di atas (dari halaman IDP) cocok di titik-titik itu, kecuali General Training band 7 yang dimulai dari 34. Di bawah 10–15 jawaban benar tidak ada rujukan yang cukup, jadi aplikasi menampilkan jumlah benar saja.",
                "ielts.org publishes only average marks: Listening bands 5/6/7/8 = 16/23/30/35; Academic Reading = 15/23/30/35; General Training Reading bands 4/5/6/7 = 15/23/30/35. The tables above (from IDP pages) match at those points, except General Training band 7, which starts at 34. Below roughly 10–15 correct there is no reliable reference, so the app shows the raw score only.",
              )}
            </p>
            <p>
              {tr("Sumber", "Sources")}:{" "}
              {[OFFICIAL, ...sources].map((u, i) => (
                <span key={u}>
                  {i > 0 ? ", " : ""}
                  <a className="underline" href={u} target="_blank" rel="noreferrer noopener">
                    {new URL(u).hostname}
                    {new URL(u).pathname.split("/").slice(-1)[0] === "listening"
                      ? " (Listening)"
                      : new URL(u).pathname.split("/").slice(-1)[0] === "reading"
                        ? " (Reading)"
                        : ""}
                  </a>
                </span>
              ))}
            </p>
          </div>
        </section>

        <section className="space-y-5">
          <h2 id="writing" className={head}>
            Writing
          </h2>
          <p className="max-w-3xl leading-relaxed">
            {tr(
              "Setiap task dinilai pada empat kriteria berbobot sama. Task 2 lebih berat daripada Task 1; di aplikasi ini penilaian diri menghitung Task 2 dua kali.",
              "Each task is assessed on four equally weighted criteria. Task 2 carries more weight than Task 1; in this app, self-assessment counts Task 2 twice.",
            )}
          </p>
          {descriptorTable("Writing", WRITING_DESCRIPTORS, [
            ["task1", "Task Achievement (Task 1)"],
            ["task2", "Task Response (Task 2)"],
            ["coherence", "Coherence & Cohesion"],
            ["lexical", "Lexical Resource"],
            ["grammar", "Grammatical Range & Accuracy"],
          ])}
          <h3 className="text-xl font-semibold">
            {tr("Contoh Task 1, Band 5–9", "Task 1 samples, Bands 5–9")}
          </h3>
          <BandExamples set={task1} />
          <h3 className="text-xl font-semibold">
            {tr("Contoh Task 2, Band 5–9", "Task 2 samples, Bands 5–9")}
          </h3>
          <BandExamples set={task2} />
        </section>

        <section className="space-y-5">
          <h2 id="speaking" className={head}>
            Speaking
          </h2>
          <p className="max-w-3xl leading-relaxed">
            {tr(
              "Empat kriteria berbobot sama dinilai sepanjang wawancara, bukan per part.",
              "Four equally weighted criteria are judged across the whole interview, not part by part.",
            )}
          </p>
          {descriptorTable("Speaking", SPEAKING_DESCRIPTORS, [
            ["fluency", "Fluency & Coherence"],
            ["lexical", "Lexical Resource"],
            ["grammar", "Grammatical Range & Accuracy"],
            ["pronunciation", "Pronunciation"],
          ])}
          <h3 className="text-xl font-semibold">
            {tr("Contoh Part 2, Band 5–9", "Part 2 samples, Bands 5–9")}
          </h3>
          <BandExamples set={speaking} />
          <p className="text-muted-foreground max-w-3xl text-sm">
            {tr(
              "Contoh jawaban ditulis untuk aplikasi ini. Band-nya perkiraan penyusun menurut deskriptor publik, bukan nilai dari examiner IELTS.",
              "These samples were written for this app. Their bands are the author's estimates from the public descriptors, not marks from an IELTS examiner.",
            )}
          </p>
        </section>

        <section className="space-y-4">
          <h2 id="overall" className={head}>
            {tr("Overall band dan kalkulator", "Overall band and calculator")}
          </h2>
          <p className="max-w-3xl leading-relaxed">
            {tr(
              "(Listening + Reading + Writing + Speaking) ÷ 4, dibulatkan ke 0,5 terdekat. Tepat di tengah dibulatkan ke atas: 6,125 → 6,0; 6,25 → 6,5; 6,75 → 7,0.",
              "(Listening + Reading + Writing + Speaking) ÷ 4, rounded to the nearest half band. Exact midpoints round up: 6.125 → 6.0; 6.25 → 6.5; 6.75 → 7.0.",
            )}
          </p>
          <Card>
            <CardContent>
              <BandCalculator />
            </CardContent>
          </Card>
        </section>

        <section className="space-y-4">
          <h2 id="jenis-skor" className={head}>
            {tr("Jenis skor di aplikasi ini", "The scores you see in this app")}
          </h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            {[
              ["Practice Score", tr("Jumlah atau persentase benar di latihan dan tes pendek. Tidak pernah dijadikan band.", "Number or percentage correct in practice and short tests. Never turned into a band.")],
              ["Estimated Band", tr("Perkiraan dari tryout 40 soal mode ujian lewat tabel di atas.", "An estimate from a 40-question exam-mode test, using the tables above.")],
              ["Self-assessed Band", tr("Band Writing/Speaking yang Anda pilih sendiri per kriteria.", "The Writing/Speaking band you choose yourself, criterion by criterion.")],
              ["Evaluated Band", tr("Nilai dari guru atau penilai manusia. Belum tersedia di aplikasi ini.", "A mark from a teacher or human rater. Not available in this app yet.")],
              ["Official IELTS Score", tr("Hanya ada di Test Report Form dari pusat tes resmi. Tidak ada skor aplikasi ini yang setara dengannya.", "Only on the Test Report Form from an official test centre. No score in this app is equivalent to it.")],
            ].map(([name, text]) => (
              <div key={name} className="rounded-xl border p-4">
                <dt className="font-semibold">{name}</dt>
                <dd className="text-muted-foreground mt-1 text-sm leading-relaxed">{text}</dd>
              </div>
            ))}
          </dl>
          <Disclaimer />
        </section>
      </main>
    </div>
  );
}
