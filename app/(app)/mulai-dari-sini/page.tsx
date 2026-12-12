import Link from "next/link";
import { Compass, ListChecks, Target } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { PEDAGOGICAL_LEVEL_LABEL } from "@/lib/content/labels";
import { startDiagnosticAction } from "./diagnostic/actions";
import { getTr } from "@/lib/i18n/get-tr";

export default async function StartHerePage() {
  const user = await requireUser();
  const { tr } = await getTr();

  const [profile, inProgress, latestCompleted] = await Promise.all([
    prisma.profile.findUnique({ where: { userId: user.id } }),
    prisma.diagnosticResult.findFirst({
      where: { userId: user.id, status: "IN_PROGRESS" },
      orderBy: { startedAt: "desc" },
    }),
    prisma.diagnosticResult.findFirst({
      where: { userId: user.id, status: "COMPLETED" },
      orderBy: { completedAt: "desc" },
    }),
  ]);

  return (
    <div className="page-container space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {tr("Mulai dari Sini", "Start Here")}
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {tr(
            "Panduan singkat untuk memulai jalur belajar IELTS Anda di Success IELTS.",
            "A short guide to starting your IELTS learning path on Success IELTS.",
          )}
        </p>
      </div>

      {!profile?.onboardingCompletedAt ? (
        <Card className="border-brand-amber/30 bg-brand-amber/5">
          <CardContent className="flex items-center justify-between gap-3 py-4">
            <p className="text-sm">
              {tr(
                "Lengkapi onboarding dulu agar rekomendasi lebih akurat.",
                "Complete onboarding first so recommendations are more accurate.",
              )}
            </p>
            <Button
              render={<Link href="/onboarding">{tr("Lengkapi", "Complete")}</Link>}
              size="sm"
              variant="outline"
            />
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader className="flex-row items-center gap-3 space-y-0">
          <span className="bg-brand-teal/10 text-brand-teal flex h-10 w-10 items-center justify-center rounded-full">
            <Target className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <CardTitle className="text-lg">1. Diagnostic Test</CardTitle>
            <CardDescription>
              {tr(
                "Cari tahu perkiraan level Anda saat ini lewat soal Grammar, Vocabulary, dan sampel empat skill IELTS.",
                "Find out your approximate current level through Grammar and Vocabulary questions plus samples of the four IELTS skills.",
              )}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {latestCompleted ? (
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">
                {tr("Estimasi terakhir", "Latest estimate")}:{" "}
                {latestCompleted.estimatedLevel
                  ? PEDAGOGICAL_LEVEL_LABEL[latestCompleted.estimatedLevel]
                  : "-"}
              </Badge>
              <Button
                render={
                  <Link href={`/mulai-dari-sini/diagnostic/${latestCompleted.id}/hasil`}>
                    {tr("Lihat hasil", "View results")}
                  </Link>
                }
                size="sm"
                variant="outline"
              />
            </div>
          ) : (
            <p className="text-muted-foreground text-sm">
              {tr(
                "Anda belum pernah mengerjakan diagnostic test. Hasilnya adalah estimasi pembelajaran, bukan skor resmi IELTS.",
                "You haven't taken the diagnostic test yet. The result is a learning estimate, not an official IELTS score.",
              )}
            </p>
          )}
          <form action={startDiagnosticAction}>
            <Button type="submit" size="sm">
              {inProgress
                ? tr("Lanjutkan Diagnostic Test", "Resume Diagnostic Test")
                : latestCompleted
                  ? tr("Ulangi Diagnostic Test", "Retake Diagnostic Test")
                  : tr("Mulai Diagnostic Test", "Start Diagnostic Test")}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center gap-3 space-y-0">
          <span className="bg-brand-navy/10 text-brand-navy flex h-10 w-10 items-center justify-center rounded-full">
            <ListChecks className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <CardTitle className="text-lg">{tr("2. Rencana Belajar", "2. Study Plan")}</CardTitle>
            <CardDescription>
              {tr(
                "Setelah diagnostic test, sistem menyusun rencana belajar harian berdasarkan kelemahan Anda, target band, dan waktu belajar yang tersedia.",
                "After the diagnostic test, the system builds a daily study plan based on your weaknesses, target band, and available study time.",
              )}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <Button
            render={
              <Link href="/rencana-belajar">{tr("Lihat Rencana Belajar", "View Study Plan")}</Link>
            }
            size="sm"
            variant="outline"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center gap-3 space-y-0">
          <span className="bg-brand-amber/10 text-brand-amber flex h-10 w-10 items-center justify-center rounded-full">
            <Compass className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <CardTitle className="text-lg">
              {tr("3. Jelajahi Materi", "3. Explore Materials")}
            </CardTitle>
            <CardDescription>
              {tr(
                "Atau langsung jelajahi katalog Materi secara bebas sesuai skill dan level yang Anda inginkan, tanpa menunggu hasil diagnostic test.",
                "Or browse the Materials catalogue freely by skill and level, without waiting for a diagnostic result.",
              )}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <Button
            render={<Link href="/materi">{tr("Buka Materi", "Open Materials")}</Link>}
            size="sm"
            variant="outline"
          />
        </CardContent>
      </Card>
    </div>
  );
}
