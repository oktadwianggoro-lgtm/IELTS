import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, ChevronRight, Clock, Construction, HelpCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { cn } from "@/lib/utils";

export default async function ModulePage({
  params,
}: {
  params: Promise<{ coursePathCode: string; moduleCode: string }>;
}) {
  const user = await requireUser();
  const { coursePathCode, moduleCode } = await params;

  const mod = await prisma.module.findUnique({
    where: { code: moduleCode },
    include: {
      coursePath: true,
      lessons: {
        where: { reviewStatus: "PUBLISHED" },
        orderBy: { order: "asc" },
        include: { _count: { select: { questions: true } } },
      },
    },
  });

  if (!mod || mod.coursePath.code !== coursePathCode) notFound();

  const progress = await prisma.lessonProgress.findMany({
    where: { userId: user.id, lessonId: { in: mod.lessons.map((l) => l.id) } },
    select: { lessonId: true, status: true },
  });
  const completed = new Set(
    progress.filter((p) => p.status === "COMPLETED").map((p) => p.lessonId),
  );
  const doneCount = mod.lessons.filter((l) => completed.has(l.id)).length;
  const pct = mod.lessons.length ? Math.round((doneCount / mod.lessons.length) * 100) : 0;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 p-4 sm:p-6">
      <div>
        <Button
          render={<Link href={`/materi/${coursePathCode}`}>Kembali ke {mod.coursePath.title}</Link>}
          variant="ghost"
          size="sm"
        />
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">{mod.title}</h1>
        <p className="text-muted-foreground mt-1 text-sm">{mod.description}</p>
      </div>

      {mod.lessons.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <Construction className="text-muted-foreground h-8 w-8" aria-hidden />
            <p className="text-sm font-medium">Segera tersedia</p>
            <p className="text-muted-foreground max-w-sm text-sm">
              Lesson untuk modul ini belum diterbitkan. Konten ditambahkan secara bertahap mengikuti
              Fase 4 dan Fase 18 Master Prompt.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">
                {doneCount} dari {mod.lessons.length} lesson selesai
              </span>
              <span className="font-medium">{pct}%</span>
            </div>
            <div
              className="bg-muted h-2 overflow-hidden rounded-full"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progres modul"
            >
              <div className="bg-success h-full rounded-full" style={{ width: `${pct}%` }} />
            </div>
          </div>

          <ol className="relative space-y-3">
            {mod.lessons.map((lesson, i) => {
              const done = completed.has(lesson.id);
              const objectives = (lesson.objectives as string[] | null) ?? [];
              return (
                <li key={lesson.id} className="relative flex gap-4">
                  {i < mod.lessons.length - 1 ? (
                    <span
                      aria-hidden
                      className="bg-border absolute top-10 bottom-[-0.75rem] left-[1.1rem] w-px"
                    />
                  ) : null}
                  <span
                    aria-hidden
                    className={cn(
                      "relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-sm font-semibold",
                      done
                        ? "border-success bg-success text-success-foreground"
                        : "border-brand-navy/30 bg-card text-brand-navy",
                    )}
                  >
                    {done ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
                  </span>
                  <Link
                    href={`/materi/${coursePathCode}/${moduleCode}/${lesson.code}`}
                    className="group bg-card hover:border-brand-navy flex min-w-0 flex-1 items-center gap-3 rounded-xl border p-4 transition-colors"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <p className="font-medium group-hover:underline">
                        {lesson.title}
                        {done ? <span className="sr-only"> (selesai)</span> : null}
                      </p>
                      {objectives[0] ? (
                        <p className="text-muted-foreground line-clamp-2 text-xs">
                          {objectives[0]}
                        </p>
                      ) : null}
                      <div className="flex flex-wrap gap-2">
                        {lesson.targetBandRange ? (
                          <Badge variant="secondary">{lesson.targetBandRange}</Badge>
                        ) : null}
                        <Badge variant="outline" className="gap-1">
                          <Clock className="h-3 w-3" aria-hidden /> {lesson.estimatedMinutes} menit
                        </Badge>
                        <Badge variant="outline" className="gap-1">
                          <HelpCircle className="h-3 w-3" aria-hidden /> {lesson._count.questions}{" "}
                          soal
                        </Badge>
                      </div>
                    </div>
                    <ChevronRight
                      className="text-muted-foreground h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );
}
