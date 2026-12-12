import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Disclaimer } from "@/components/disclaimer";
import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { PEDAGOGICAL_LEVEL_LABEL, SKILL_AREA_LABEL } from "@/lib/content/labels";
import { generateStudyPlanAction } from "../actions";
import { getTr } from "@/lib/i18n/get-tr";
import type { Tr } from "@/lib/i18n/tr";
import { PageHeader, PageShell } from "@/components/layout/page-header";

function confidenceLabel(confidence: number, tr: Tr): string {
  if (confidence < 0.25) return tr("Rendah", "Low");
  if (confidence < 0.45) return tr("Sedang-rendah", "Low-moderate");
  return tr("Sedang", "Moderate");
}

export default async function DiagnosticResultPage({
  params,
}: {
  params: Promise<{ resultId: string }>;
}) {
  const user = await requireUser();
  const { tr } = await getTr();
  const { resultId } = await params;

  const result = await prisma.diagnosticResult.findUnique({
    where: { id: resultId },
    include: { skillEstimates: { orderBy: { scorePercent: "asc" } } },
  });
  if (!result || result.userId !== user.id) notFound();
  if (result.status !== "COMPLETED") redirect(`/mulai-dari-sini/diagnostic/${resultId}`);

  const overallCorrect = result.skillEstimates.reduce((sum, s) => sum + s.correctCount, 0);
  const overallTotal = result.skillEstimates.reduce((sum, s) => sum + s.totalCount, 0);

  async function onGeneratePlan() {
    "use server";
    await generateStudyPlanAction(resultId);
  }

  return (
    <PageShell>
      <PageHeader
        breadcrumbs={[
          { label: tr("Mulai dari Sini", "Start Here"), href: "/mulai-dari-sini" },
          { label: tr("Hasil Diagnostic Test", "Diagnostic Test Results") },
        ]}
        title={tr("Hasil Diagnostic Test", "Diagnostic Test Results")}
        description={tr(
          `${overallCorrect} dari ${overallTotal} jawaban benar secara keseluruhan.`,
          `${overallCorrect} of ${overallTotal} answers correct overall.`,
        )}
      />

      <Card className="border-brand-navy/20 bg-brand-navy/5">
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>
              {tr("Estimasi level", "Estimated level")}:{" "}
              {result.estimatedLevel ? PEDAGOGICAL_LEVEL_LABEL[result.estimatedLevel] : "-"}
            </Badge>
            <Badge variant="outline">
              {tr("Keyakinan", "Confidence")}: {confidenceLabel(result.confidence ?? 0, tr)} (
              {Math.round((result.confidence ?? 0) * 100)}%)
            </Badge>
          </div>
          <p className="text-muted-foreground text-sm">
            {tr(
              `Estimasi ini didasarkan pada ${overallTotal} soal dari bank soal yang tersedia saat ini dan akan semakin akurat seiring bertambahnya konten dan aktivitas belajar Anda. Ini`,
              `This estimate is based on ${overallTotal} questions from the current question bank and will become more accurate as content and your study activity grow. It is`,
            )}{" "}
            <strong>{tr("bukan", "not")}</strong>{" "}
            {tr("skor resmi IELTS.", "an official IELTS score.")}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{tr("Hasil per Skill", "Results by Skill")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {result.skillEstimates.map((s) => (
            <div key={s.skill} className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span>{SKILL_AREA_LABEL[s.skill]}</span>
                <span className="text-muted-foreground">
                  {s.correctCount}/{s.totalCount} ({s.scorePercent}%)
                </span>
              </div>
              <Progress value={s.scorePercent} />
            </div>
          ))}
        </CardContent>
      </Card>

      <form action={onGeneratePlan}>
        <Button type="submit" size="lg" className="w-full">
          {tr("Buat Rencana Belajar Saya", "Create My Study Plan")}
        </Button>
      </form>

      <Button
        render={<Link href="/dashboard">{tr("Kembali ke Beranda", "Back to Home")}</Link>}
        variant="outline"
        className="w-full"
      />

      <Disclaimer />
    </PageShell>
  );
}
