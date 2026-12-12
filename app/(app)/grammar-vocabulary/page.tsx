import Link from "next/link";
import { BookA, CheckCircle2, Circle, CircleDot, Dumbbell, SpellCheck } from "lucide-react";
import type { SkillArea } from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { getTr } from "@/lib/i18n/get-tr";
import type { Tr } from "@/lib/i18n/tr";
import {
  MAIN_PATH_CODES,
  PATH_LEVEL_INFO,
  getPathsWithProgress,
  percent,
  type ModuleProgress,
  type PathProgress,
} from "@/lib/learning-path/data";

export const metadata = { title: "Grammar & Vocabulary" };

/**
 * Paraphrased (not quoted) from the public IELTS Writing/Speaking band
 * descriptors for Grammatical Range & Accuracy and Lexical Resource.
 */
function descriptorRows(tr: Tr) {
  return [
    {
      band: "5",
      gra: tr(
        "Struktur terbatas; mencoba kalimat kompleks tetapi sering salah. Kesalahan cukup sering dan kadang mengganggu pemahaman.",
        "Limited range of structures; attempts complex sentences but they are often inaccurate. Errors are frequent and can cause some difficulty.",
      ),
      lr: tr(
        "Kosakata terbatas, cukup untuk tugas dasar. Kesalahan ejaan/bentuk kata terlihat dan kadang menyulitkan pembaca.",
        "Limited vocabulary, just adequate for the task. Noticeable spelling and word-formation errors that may cause difficulty.",
      ),
    },
    {
      band: "6",
      gra: tr(
        "Campuran kalimat sederhana dan kompleks. Ada kesalahan, tetapi jarang mengganggu komunikasi.",
        "A mix of simple and complex sentence forms. Some errors, but they rarely reduce communication.",
      ),
      lr: tr(
        "Kosakata memadai; mencoba kata yang kurang umum walau kadang tidak tepat. Kesalahan tidak menghambat komunikasi.",
        "Adequate range; attempts less common words with some inaccuracy. Errors do not impede communication.",
      ),
    },
    {
      band: "7",
      gra: tr(
        "Beragam struktur kompleks; banyak kalimat bebas kesalahan. Kontrol grammar dan tanda baca baik.",
        "A variety of complex structures; frequent error-free sentences. Good control of grammar and punctuation.",
      ),
      lr: tr(
        "Kosakata cukup luas untuk fleksibel dan presisi; memakai kata kurang umum dengan sadar gaya dan kolokasi.",
        "Sufficient range for flexibility and precision; uses less common items with awareness of style and collocation.",
      ),
    },
    {
      band: "8+",
      gra: tr(
        "Rentang struktur luas dan fleksibel; sebagian besar kalimat bebas kesalahan, kesalahan sangat jarang.",
        "A wide, flexible range of structures; most sentences are error-free with only very occasional slips.",
      ),
      lr: tr(
        "Kosakata luas dipakai dengan lancar dan tepat; kata tidak umum dan idiomatik dipakai dengan terampil.",
        "A wide range used fluently and precisely; skilful use of uncommon and idiomatic items.",
      ),
    },
  ];
}

function LessonRow({ m, tr }: { m: ModuleProgress; tr: Tr }) {
  return (
    <ul className="space-y-1">
      {m.lessons.map((l) => (
        <li key={l.code}>
          <Link
            href={l.href}
            className="hover:bg-muted flex items-start gap-2 rounded-md px-2 py-1.5 text-sm"
          >
            {l.completed ? (
              <CheckCircle2 className="text-brand-teal mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            ) : l.inProgress ? (
              <CircleDot className="text-brand-navy mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            ) : (
              <Circle className="text-muted-foreground mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            )}
            <span className="flex-1">{l.title}</span>
            <span className="text-muted-foreground shrink-0 text-xs">
              {l.estimatedMinutes} {tr("mnt", "min")}
            </span>
            <span className="sr-only">
              {l.completed
                ? tr("selesai", "completed")
                : l.inProgress
                  ? tr("sedang dipelajari", "in progress")
                  : tr("belum dimulai", "not started")}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function SkillColumn({
  skill,
  title,
  icon,
  paths,
  track,
  questionCount,
  focus,
  tr,
}: {
  skill: SkillArea;
  title: string;
  icon: React.ReactNode;
  paths: PathProgress[];
  track: PathProgress | undefined;
  questionCount: number;
  focus: string;
  tr: Tr;
}) {
  const levelModules = paths
    .map((p) => ({ path: p, module: p.modules.find((m) => m.skill === skill) }))
    .filter((x): x is { path: PathProgress; module: ModuleProgress } => Boolean(x.module));
  const all = [...levelModules.map((x) => x.module), ...(track?.modules ?? [])];
  const done = all.reduce((s, m) => s + m.completed, 0);
  const total = all.reduce((s, m) => s + m.total, 0);

  return (
    <section className="space-y-4" aria-labelledby={`${focus}-heading`}>
      <Card>
        <CardHeader className="pb-3">
          <CardTitle id={`${focus}-heading`} className="flex items-center gap-2 text-xl">
            {icon} {title}
          </CardTitle>
          <CardDescription>
            {done}/{total} {tr("lesson selesai", "lessons completed")} · {questionCount}{" "}
            {tr("soal latihan", "practice questions")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div
            role="progressbar"
            aria-label={`${title} ${percent(done, total)}%`}
            aria-valuenow={percent(done, total)}
            aria-valuemin={0}
            aria-valuemax={100}
            className="bg-muted h-2 overflow-hidden rounded-full"
          >
            <div
              className="bg-brand-teal h-full rounded-full"
              style={{ width: `${percent(done, total)}%` }}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/latihan-harian?fokus=${focus}`}
              className="bg-brand-navy inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-white hover:opacity-90"
            >
              <Dumbbell className="h-4 w-4" aria-hidden />
              {tr(`Latihan ${title}`, `Practise ${title}`)}
            </Link>
            {track ? (
              <Link
                href={track.href}
                className="hover:border-brand-navy inline-flex items-center rounded-lg border px-3 py-2 text-sm font-medium"
              >
                {track.title}
              </Link>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {track && track.total > 0 ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{track.title}</CardTitle>
            {track.description ? <CardDescription>{track.description}</CardDescription> : null}
          </CardHeader>
          <CardContent>
            {track.modules.map((m) => (
              <LessonRow key={m.code} m={m} tr={tr} />
            ))}
          </CardContent>
        </Card>
      ) : null}

      {levelModules.map(({ path, module }) => {
        const info = PATH_LEVEL_INFO[path.code as keyof typeof PATH_LEVEL_INFO];
        return (
          <Card key={module.code}>
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">CEFR {info.cefr}</Badge>
                <Badge variant="outline">IELTS {info.band}</Badge>
                <span className="text-muted-foreground ml-auto text-xs">
                  {module.completed}/{module.total}
                </span>
              </div>
              <CardTitle className="text-base">
                <Link href={module.href} className="hover:underline">
                  {path.title}
                </Link>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <LessonRow m={module} tr={tr} />
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
}

export default async function GrammarVocabularyPage() {
  const user = await requireUser();
  const { tr } = await getTr();

  const [paths, counts] = await Promise.all([
    getPathsWithProgress(user.id),
    prisma.question.groupBy({
      by: ["skill"],
      where: {
        reviewStatus: "PUBLISHED",
        listeningPassageId: null,
        readingPassageId: null,
        skill: { in: ["GRAMMAR", "VOCABULARY"] },
      },
      _count: { _all: true },
    }),
  ]);

  const main = MAIN_PATH_CODES.map((c) => paths.find((p) => p.code === c)).filter(
    (p): p is PathProgress => Boolean(p),
  );
  const countOf = (s: SkillArea) => counts.find((c) => c.skill === s)?._count._all ?? 0;

  return (
    <div className="page-container space-y-8 p-4 sm:p-6 lg:p-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Grammar & Vocabulary</h1>
        <p className="text-muted-foreground mt-1 max-w-3xl text-sm">
          {tr(
            "Fondasi untuk keempat skill IELTS. Di Writing dan Speaking, Grammatical Range & Accuracy dan Lexical Resource masing-masing adalah satu dari empat kriteria penilaian dengan bobot sama (25%). Di Listening dan Reading, keduanya menentukan seberapa cepat Anda memahami teks dan menjawab dengan ejaan yang benar.",
            "The foundation for all four IELTS skills. In Writing and Speaking, Grammatical Range & Accuracy and Lexical Resource are each one of four equally weighted criteria (25%). In Listening and Reading they decide how quickly you understand the text and whether your answers are spelt correctly.",
          )}
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <SkillColumn
          skill="GRAMMAR"
          title="Grammar"
          icon={<SpellCheck className="h-5 w-5" aria-hidden />}
          paths={main}
          track={paths.find((p) => p.code === "PATH-GRAMMAR-LAB")}
          questionCount={countOf("GRAMMAR")}
          focus="grammar"
          tr={tr}
        />
        <SkillColumn
          skill="VOCABULARY"
          title="Vocabulary"
          icon={<BookA className="h-5 w-5" aria-hidden />}
          paths={main}
          track={paths.find((p) => p.code === "PATH-VOCAB-BUILDER")}
          questionCount={countOf("VOCABULARY")}
          focus="vocabulary"
          tr={tr}
        />
      </div>

      <section className="space-y-3" aria-labelledby="descriptor-heading">
        <h2 id="descriptor-heading" className="text-lg font-semibold">
          {tr(
            "Apa yang dinilai penguji? (ringkasan band descriptor)",
            "What do examiners look for? (band descriptor summary)",
          )}
        </h2>
        <p className="text-muted-foreground text-sm">
          {tr(
            "Parafrase dari band descriptor publik IELTS Writing & Speaking — bukan kutipan resmi. Gunakan untuk menentukan apa yang perlu ditingkatkan agar naik satu band.",
            "Paraphrased from the public IELTS Writing & Speaking band descriptors — not the official wording. Use it to see what to improve to move up a band.",
          )}
        </p>
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="bg-muted">
              <tr>
                <th scope="col" className="w-16 px-3 py-2">
                  Band
                </th>
                <th scope="col" className="px-3 py-2">
                  Grammatical Range & Accuracy
                </th>
                <th scope="col" className="px-3 py-2">
                  Lexical Resource
                </th>
              </tr>
            </thead>
            <tbody>
              {descriptorRows(tr).map((r) => (
                <tr key={r.band} className="border-t align-top">
                  <th scope="row" className="px-3 py-2 font-semibold">
                    {r.band}
                  </th>
                  <td className="px-3 py-2">{r.gra}</td>
                  <td className="px-3 py-2">{r.lr}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
