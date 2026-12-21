import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpenText, Headphones, Mic, PenSquare } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PackBreadcrumb } from "@/components/tryout/pack-breadcrumb";
import { requireUser } from "@/lib/auth/rbac";
import type { PackTier } from "@/lib/content/pack-schema";
import { prisma } from "@/lib/db";
import { getTr } from "@/lib/i18n/get-tr";
import { getPackageProgress, type PackSkill } from "@/lib/tryout/package-results";
import { TIER_INFO } from "@/lib/tryout/tiers";

export const metadata = { title: "Paket Tryout" };

export default async function PackagePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const user = await requireUser();
  const { tr } = await getTr();
  const pack = await prisma.testPackage.findUnique({
    where: { code },
    include: { listeningTest: true, readingTest: true },
  });
  if (!pack || pack.reviewStatus !== "PUBLISHED") notFound();
  const [progress, history] = await Promise.all([
    getPackageProgress(user.id, [pack]).then((m) => m.get(pack.id)!),
    prisma.attempt.findMany({
      where: {
        userId: user.id,
        mockTestId: { in: [pack.listeningTestId, pack.readingTestId] },
        status: { not: "IN_PROGRESS" },
      },
      orderBy: { submittedAt: "desc" },
      take: 10,
    }),
  ]);
  const steps: { skill: PackSkill; icon: typeof Mic; href: string; name: string; info: string }[] =
    [
      {
        skill: "LISTENING",
        icon: Headphones,
        href: `/tryout/${pack.listeningTest.code}`,
        name: "Listening",
        info: tr("4 part · 40 soal · ±32 menit", "4 parts · 40 questions · about 32 min"),
      },
      {
        skill: "READING",
        icon: BookOpenText,
        href: `/tryout/${pack.readingTest.code}`,
        name: "Academic Reading",
        info: tr("3 bacaan · 40 soal · 60 menit", "3 passages · 40 questions · 60 min"),
      },
      {
        skill: "WRITING",
        icon: PenSquare,
        href: `/tryout/paket/${pack.code}/writing`,
        name: "Academic Writing",
        info: tr("Task 1 + Task 2 · 60 menit", "Task 1 + Task 2 · 60 min"),
      },
      {
        skill: "SPEAKING",
        icon: Mic,
        href: `/tryout/paket/${pack.code}/speaking`,
        name: "Speaking",
        info: tr("Part 1–3 · 11–14 menit", "Parts 1–3 · 11–14 min"),
      },
    ];

  return (
    <div className="page-container space-y-6 p-4 sm:p-6 lg:p-8">
      <PackBreadcrumb label={tr("Navigasi halaman", "Breadcrumb")} current={pack.title} />
      <div>
        <div className="mb-2 flex flex-wrap gap-1.5">
          <Badge variant="outline">{TIER_INFO[pack.tier as PackTier].en}</Badge>
          <Badge variant="outline">
            {tr("Sasaran band", "Target band")} {pack.targetBand}
          </Badge>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">{pack.title}</h1>
        <p className="text-muted-foreground mt-1 max-w-2xl text-sm">{pack.description}</p>
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-semibold">
              {tr("Perkiraan band keseluruhan", "Estimated overall band")}
            </p>
            <p className="text-muted-foreground max-w-xl text-sm">
              {progress.overall === null
                ? tr(
                    "Muncul setelah keempat skill selesai dan Writing serta Speaking sudah Anda nilai.",
                    "Shown once all four skills are finished and you have assessed Writing and Speaking.",
                  )
                : tr(
                    "Gabungan estimasi Listening/Reading dan penilaian diri Writing/Speaking. Bukan skor resmi IELTS.",
                    "Combines Listening/Reading estimates with your Writing/Speaking self-assessment. Not an official IELTS score.",
                  )}
            </p>
          </div>
          <p className="text-brand-navy text-4xl font-bold tabular-nums">
            {progress.overall?.toFixed(1) ?? "–"}
          </p>
        </CardContent>
      </Card>

      <ol className="grid gap-4 md:grid-cols-2">
        {steps.map((s, i) => {
          const st = progress[s.skill];
          const self = s.skill === "WRITING" || s.skill === "SPEAKING";
          return (
            <li key={s.skill}>
              <Card className="h-full">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <s.icon className="text-brand-navy h-6 w-6" aria-hidden />
                      <div>
                        <CardTitle>
                          {i + 1}. {s.name}
                        </CardTitle>
                        <p className="text-muted-foreground text-sm">{s.info}</p>
                      </div>
                    </div>
                    {st.band !== null || st.raw ? (
                      <div className="text-right">
                        <p className="text-xl font-bold tabular-nums">
                          {st.band !== null ? st.band.toFixed(1) : st.raw}
                        </p>
                        <p className="text-muted-foreground text-xs">
                          {self
                            ? tr("penilaian diri", "self-assessed")
                            : st.band !== null
                              ? `${tr("estimasi", "estimate")} · ${st.raw}`
                              : tr("benar", "correct")}
                        </p>
                      </div>
                    ) : null}
                  </div>
                </CardHeader>
                <CardContent className="mt-auto">
                  <Button
                    render={<Link href={s.href} aria-label={`${s.name}`} />}
                    variant={st.state === "done" ? "outline" : "default"}
                  >
                    {st.state === "none"
                      ? tr("Mulai", "Start")
                      : st.state === "in-progress"
                        ? tr("Lanjutkan", "Continue")
                        : self && st.band === null
                          ? tr("Nilai jawaban", "Assess your answer")
                          : tr("Lihat hasil / ulangi", "View result / retake")}
                  </Button>
                </CardContent>
              </Card>
            </li>
          );
        })}
      </ol>

      {history.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {tr("Riwayat Listening dan Reading", "Listening and Reading history")}
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-border divide-y text-sm">
            {history.map((a) => {
              const r = a.result as { rawScore: number; maxRawScore: number; band: number | null };
              return (
                <p key={a.id} className="flex flex-wrap justify-between gap-2 py-2">
                  <span>
                    {a.mockTestId === pack.listeningTestId ? "Listening" : "Reading"} ·{" "}
                    {a.mode === "PRACTICE" ? tr("latihan", "practice") : tr("ujian", "exam")} ·{" "}
                    {a.submittedAt?.toLocaleDateString("id-ID", { dateStyle: "medium" })}
                  </span>
                  <span className="tabular-nums">
                    {r?.rawScore}/{r?.maxRawScore}
                    {r?.band != null ? ` · Band ${r.band.toFixed(1)}` : ""}
                  </span>
                </p>
              );
            })}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
