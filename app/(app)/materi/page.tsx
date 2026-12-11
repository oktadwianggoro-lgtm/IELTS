import Link from "next/link";
import { ArrowRight, Flag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/db";

const MAIN_LEVEL_CODES = [
  "PATH-STARTER",
  "PATH-A1",
  "PATH-A2",
  "PATH-B1",
  "PATH-B2",
  "PATH-C1",
  "PATH-ENRICHMENT",
];

export default async function MateriCatalogPage() {
  const coursePaths = await prisma.coursePath.findMany({
    orderBy: { order: "asc" },
    include: {
      modules: {
        include: { _count: { select: { lessons: { where: { reviewStatus: "PUBLISHED" } } } } },
      },
      _count: { select: { modules: true } },
    },
  });

  const mainPaths = coursePaths.filter((p) => MAIN_LEVEL_CODES.includes(p.code));
  const specialPaths = coursePaths.filter((p) => !MAIN_LEVEL_CODES.includes(p.code));

  function publishedCount(path: (typeof coursePaths)[number]) {
    return path.modules.reduce((sum, m) => sum + m._count.lessons, 0);
  }

  function PathCard({ path, step }: { path: (typeof coursePaths)[number]; step?: number }) {
    const available = publishedCount(path);
    return (
      <Link key={path.id} href={`/materi/${path.code}`} className="group">
        <Card className="hover:border-brand-navy h-full transition-colors">
          <CardHeader>
            {step !== undefined ? (
              <span className="text-link-accent text-xs font-semibold tracking-wide uppercase">
                Langkah {step}
              </span>
            ) : null}
            <CardTitle className="flex items-start justify-between gap-2 text-base">
              {path.title}
              <ArrowRight
                className="text-muted-foreground mt-0.5 h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                aria-hidden
              />
            </CardTitle>
            <CardDescription>{path.description}</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center gap-2">
            <Badge variant="secondary">{path.modules.length} modul</Badge>
            {available > 0 ? (
              <Badge variant="outline">{available} lesson tersedia</Badge>
            ) : (
              <Badge variant="outline">Segera tersedia</Badge>
            )}
          </CardContent>
        </Card>
      </Link>
    );
  }

  return (
    <div className="page-container space-y-8 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Materi</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Jalur belajar berjenjang dari Starter/Pre-A1 hingga enrichment Band 7.5–9, plus jalur
          khusus Grammar, Vocabulary, Pronunciation, dan Strategi Tes.
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl bg-linear-to-br from-[#1e3a6b] to-[#0b756c] p-5 text-white sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Flag className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <div>
            <p className="font-semibold">Baru mulai? Kenali dulu tesnya.</p>
            <p className="text-sm text-white/85">
              Pelajari apa itu IELTS, bedanya dengan TOEFL, PTE, TOEP, dan Duolingo, lalu ikuti
              langkah 1 sampai 7 di bawah secara berurutan.
            </p>
          </div>
        </div>
        <Link
          href="/materi/PATH-TEST-STRATEGY"
          className="shrink-0 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[#1e3a6b] hover:bg-white/90"
        >
          Strategi Tes →
        </Link>
      </div>

      <section className="space-y-3">
        <h2 className="text-muted-foreground text-sm font-semibold tracking-wide uppercase">
          Jalur Berjenjang — dari nol sampai Band 9
        </h2>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {mainPaths.map((path, i) => (
            <li key={path.id}>
              <PathCard path={path} step={i + 1} />
            </li>
          ))}
        </ol>
      </section>

      <section className="space-y-3">
        <h2 className="text-muted-foreground text-sm font-semibold tracking-wide uppercase">
          Jalur Khusus
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {specialPaths.map((path) => (
            <PathCard key={path.id} path={path} />
          ))}
        </div>
      </section>
    </div>
  );
}
