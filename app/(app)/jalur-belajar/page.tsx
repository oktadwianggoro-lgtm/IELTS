import Link from "next/link";
import { ArrowRight, CheckCircle2, Compass, Flag, MapPin, Target } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { SKILL_AREA_LABEL } from "@/lib/content/labels";
import { getTr } from "@/lib/i18n/get-tr";
import {
  MAIN_PATH_CODES,
  PATH_LEVEL_INFO,
  getPathsWithProgress,
  pathForLevel,
  pathForTargetBand,
  percent,
} from "@/lib/learning-path/data";

export const metadata = { title: "Jalur Belajar / Learning Path" };

function Bar({ value, label }: { value: number; label: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      className="bg-muted h-2 w-full overflow-hidden rounded-full"
    >
      <div className="bg-brand-teal h-full rounded-full" style={{ width: `${value}%` }} />
    </div>
  );
}

export default async function LearningPathPage() {
  const user = await requireUser();
  const { tr, locale } = await getTr();

  const [paths, profile, diagnostic] = await Promise.all([
    getPathsWithProgress(user.id),
    prisma.profile.findUnique({
      where: { userId: user.id },
      select: { targetOverallBand: true, testType: true, testDate: true },
    }),
    prisma.diagnosticResult.findFirst({
      where: { userId: user.id, status: "COMPLETED" },
      orderBy: { completedAt: "desc" },
      select: { estimatedLevel: true },
    }),
  ]);

  const main = MAIN_PATH_CODES.map((code) => paths.find((p) => p.code === code)).filter(
    (p): p is NonNullable<typeof p> => Boolean(p),
  );
  const special = paths.filter(
    (p) => !(MAIN_PATH_CODES as readonly string[]).includes(p.code) && p.total > 0,
  );

  const startCode = diagnostic?.estimatedLevel ? pathForLevel(diagnostic.estimatedLevel) : null;
  const goalCode = profile?.targetOverallBand ? pathForTargetBand(profile.targetOverallBand) : null;
  const startIdx = startCode ? main.findIndex((p) => p.code === startCode) : -1;
  const goalIdx = goalCode ? main.findIndex((p) => p.code === goalCode) : -1;

  // "Current" step: the first step from the recommended start that isn't finished.
  const currentIdx = main.findIndex(
    (p, i) => i >= Math.max(startIdx, 0) && p.total > 0 && p.completed < p.total,
  );
  const current = currentIdx >= 0 ? main[currentIdx] : null;

  const totalDone = main.reduce((s, p) => s + p.completed, 0);
  const totalAll = main.reduce((s, p) => s + p.total, 0);

  const testTypeLabel =
    profile?.testType === "ACADEMIC"
      ? "Academic"
      : profile?.testType === "GENERAL_TRAINING"
        ? "General Training"
        : tr("Belum ditentukan", "Not decided yet");

  return (
    <div className="page-container space-y-8 p-4 sm:p-6 lg:p-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">
          {tr("Jalur Belajar", "Learning Path")}
        </h1>
        <p className="text-muted-foreground mt-1 max-w-3xl text-sm">
          {tr(
            "Peta perjalanan Anda dari dasar hingga Band 9. Setiap langkah berisi enam keterampilan (Grammar, Vocabulary, Listening, Reading, Writing, Speaking) yang disusun mengikuti level CEFR dan format resmi IELTS.",
            "Your journey from the basics to Band 9. Every step covers six skills (Grammar, Vocabulary, Listening, Reading, Writing, Speaking), organised by CEFR level and the official IELTS format.",
          )}
        </p>
      </header>

      {/* Personal summary */}
      <section className="grid gap-3 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4" aria-hidden /> {tr("Titik mulai", "Starting point")}
            </CardDescription>
            <CardTitle className="text-lg">
              {startIdx >= 0
                ? `${main[startIdx].title} (${PATH_LEVEL_INFO[main[startIdx].code as keyof typeof PATH_LEVEL_INFO].cefr})`
                : tr("Belum ada hasil diagnostic", "No diagnostic result yet")}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground text-sm">
            {startIdx >= 0 ? (
              tr(
                "Berdasarkan Diagnostic Test terakhir Anda.",
                "Based on your latest Diagnostic Test.",
              )
            ) : (
              <Link href="/mulai-dari-sini" className="text-link-accent font-medium underline">
                {tr(
                  "Ikuti Diagnostic Test untuk menentukan level awal",
                  "Take the Diagnostic Test to find your level",
                )}
              </Link>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Target className="h-4 w-4" aria-hidden /> {tr("Target", "Target")}
            </CardDescription>
            <CardTitle className="text-lg">
              {profile?.targetOverallBand
                ? `Band ${profile.targetOverallBand.toFixed(1)} · ${testTypeLabel}`
                : tr("Target band belum diisi", "No target band yet")}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground text-sm">
            {goalIdx >= 0 ? (
              tr(
                `Selesaikan sampai langkah ${goalIdx + 1} (${main[goalIdx].title}).`,
                `Finish up to step ${goalIdx + 1} (${main[goalIdx].title}).`,
              )
            ) : (
              <Link href="/onboarding" className="text-link-accent font-medium underline">
                {tr("Lengkapi tujuan belajar", "Set your study goal")}
              </Link>
            )}
            {profile?.testDate ? (
              <span className="block">
                {tr("Tanggal tes", "Test date")}:{" "}
                {profile.testDate.toLocaleDateString(locale === "en" ? "en-GB" : "id-ID", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </span>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" aria-hidden />{" "}
              {tr("Progres keseluruhan", "Overall progress")}
            </CardDescription>
            <CardTitle className="text-lg">
              {totalDone}/{totalAll} {tr("lesson selesai", "lessons completed")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Bar
              value={percent(totalDone, totalAll)}
              label={tr("Progres keseluruhan", "Overall progress")}
            />
          </CardContent>
        </Card>
      </section>

      {/* Continue */}
      {current?.nextLesson ? (
        <section className="flex flex-col gap-3 rounded-2xl bg-linear-to-br from-[#1e3a6b] to-[#0b756c] p-5 text-white sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Compass className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
            <div>
              <p className="text-sm text-white/80">
                {tr("Lanjutkan di", "Continue in")} {current.title} ·{" "}
                {SKILL_AREA_LABEL[current.nextLesson.skill]}
              </p>
              <p className="font-semibold">{current.nextLesson.title}</p>
            </div>
          </div>
          <Link
            href={current.nextLesson.href}
            className="shrink-0 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[#1e3a6b] hover:bg-white/90"
          >
            {current.nextLesson.inProgress
              ? tr("Lanjutkan lesson →", "Resume lesson →")
              : tr("Mulai lesson →", "Start lesson →")}
          </Link>
        </section>
      ) : null}

      {/* The seven steps */}
      <section className="space-y-3" aria-labelledby="steps-heading">
        <h2
          id="steps-heading"
          className="text-muted-foreground text-sm font-semibold tracking-wide uppercase"
        >
          {tr("Tujuh langkah — dari nol sampai Band 9", "Seven steps — from zero to Band 9")}
        </h2>
        <ol className="relative space-y-4 border-l-2 border-dashed pl-6">
          {main.map((path, i) => {
            const info = PATH_LEVEL_INFO[path.code as keyof typeof PATH_LEVEL_INFO];
            const pct = percent(path.completed, path.total);
            const done = path.total > 0 && path.completed === path.total;
            const isCurrent = current?.code === path.code;
            return (
              <li key={path.code} className="relative">
                <span
                  aria-hidden
                  className={`absolute top-5 -left-[2.1rem] flex h-6 w-6 items-center justify-center rounded-full border-2 text-xs font-bold ${
                    done
                      ? "border-brand-teal bg-brand-teal text-white"
                      : isCurrent
                        ? "border-brand-navy bg-brand-navy text-white"
                        : "bg-background"
                  }`}
                >
                  {done ? "✓" : i + 1}
                </span>
                <Card className={isCurrent ? "border-brand-navy border-2" : undefined}>
                  <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-link-accent text-xs font-semibold tracking-wide uppercase">
                        {tr("Langkah", "Step")} {i + 1}
                      </span>
                      <Badge variant="secondary">CEFR {info.cefr}</Badge>
                      <Badge variant="outline">IELTS {info.band}</Badge>
                      {i === startIdx ? (
                        <Badge>{tr("Titik mulai Anda", "Your starting point")}</Badge>
                      ) : null}
                      {i === goalIdx ? (
                        <Badge className="bg-brand-amber text-brand-amber-foreground">
                          <Flag className="h-3 w-3" aria-hidden />{" "}
                          {tr("Target Anda", "Your target")}
                        </Badge>
                      ) : null}
                      {done ? (
                        <Badge className="bg-success text-success-foreground">
                          {tr("Selesai", "Completed")}
                        </Badge>
                      ) : null}
                    </div>
                    <CardTitle className="flex items-start justify-between gap-2 text-lg">
                      <Link href={path.href} className="hover:underline">
                        {path.title}
                      </Link>
                    </CardTitle>
                    {path.description ? (
                      <CardDescription>{path.description}</CardDescription>
                    ) : null}
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-1">
                      <div className="text-muted-foreground flex justify-between text-xs">
                        <span>
                          {path.completed}/{path.total} lesson · ±{Math.round(path.minutes / 60)}{" "}
                          {tr("jam", "h")}
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <Bar value={pct} label={`${path.title} ${pct}%`} />
                    </div>
                    <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                      {path.modules.map((m) => (
                        <li key={m.code}>
                          <Link
                            href={m.href}
                            className="hover:border-brand-navy flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm transition-colors"
                          >
                            <span className="font-medium">{SKILL_AREA_LABEL[m.skill]}</span>
                            <span className="text-muted-foreground text-xs">
                              {m.completed}/{m.total}
                              {m.total > 0 && m.completed === m.total ? " ✓" : ""}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    {path.nextLesson ? (
                      <Button
                        render={<Link href={path.nextLesson.href} />}
                        variant={isCurrent ? "default" : "outline"}
                        size="sm"
                      >
                        {path.completed === 0
                          ? tr("Mulai langkah ini", "Start this step")
                          : tr("Lanjutkan", "Continue")}
                        <ArrowRight aria-hidden />
                      </Button>
                    ) : null}
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Special tracks */}
      {special.length > 0 ? (
        <section className="space-y-3" aria-labelledby="special-heading">
          <h2
            id="special-heading"
            className="text-muted-foreground text-sm font-semibold tracking-wide uppercase"
          >
            {tr("Jalur pendamping — kapan saja", "Companion tracks — any time")}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {special.map((p) => {
              const pct = percent(p.completed, p.total);
              return (
                <Link key={p.code} href={p.href} className="group">
                  <Card className="hover:border-brand-navy h-full transition-colors">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">{p.title}</CardTitle>
                      {p.description ? <CardDescription>{p.description}</CardDescription> : null}
                    </CardHeader>
                    <CardContent className="space-y-1">
                      <div className="text-muted-foreground flex justify-between text-xs">
                        <span>
                          {p.completed}/{p.total} lesson
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <Bar value={pct} label={`${p.title} ${pct}%`} />
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}
