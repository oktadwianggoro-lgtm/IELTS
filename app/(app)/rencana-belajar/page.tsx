import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StudyPlanItemRow } from "@/components/study-plan/study-plan-item-row";
import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { SKILL_AREA_LABEL } from "@/lib/content/labels";
import type { SkillArea } from "@prisma/client";
import { getTr } from "@/lib/i18n/get-tr";
import { intlLocale, type Tr } from "@/lib/i18n/tr";
import type { Locale } from "@/lib/i18n/dictionary";
import { localizePlanReason } from "@/lib/study-plan/generate";
import { regenerateStudyPlanAction } from "./actions";

function formatDateHeading(date: Date, today: Date, tr: Tr, locale: Locale): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const t = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const diffDays = Math.round((d.getTime() - t.getTime()) / 86_400_000);
  if (diffDays === 0) return tr("Hari ini", "Today");
  if (diffDays === 1) return tr("Besok", "Tomorrow");
  return d.toLocaleDateString(intlLocale(locale), {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

export default async function StudyPlanPage() {
  const user = await requireUser();
  const { tr, locale } = await getTr();
  const latestDiagnostic = await prisma.diagnosticResult.findFirst({
    where: { userId: user.id, status: "COMPLETED" },
    orderBy: { completedAt: "desc" },
    select: { id: true },
  });

  const plan = await prisma.studyPlan.findFirst({
    where: { userId: user.id, isActive: true },
    orderBy: { createdAt: "desc" },
    include: {
      items: {
        orderBy: [{ scheduledDate: "asc" }, { order: "asc" }],
        include: { lesson: { include: { module: { include: { coursePath: true } } } } },
      },
    },
  });

  if (!plan || plan.items.length === 0) {
    return (
      <div className="page-container space-y-6 p-4 sm:p-6 lg:p-8">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {tr("Rencana Belajar", "Study Plan")}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {tr("Belum ada rencana belajar aktif.", "You don't have an active study plan yet.")}
          </p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {tr("Buat rencana belajar Anda", "Create your study plan")}
            </CardTitle>
            <CardDescription>
              {tr(
                "Rencana belajar dibuat otomatis berdasarkan hasil diagnostic test, target band, dan waktu belajar harian Anda.",
                "Your study plan is generated automatically from your diagnostic result, target band, and daily study time.",
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {latestDiagnostic ? (
              <form action={regenerateStudyPlanAction}>
                <Button type="submit">
                  {tr(
                    "Buat dari hasil diagnostic terakhir",
                    "Create from my latest diagnostic result",
                  )}
                </Button>
              </form>
            ) : null}
            <Button
              render={
                <Link href="/mulai-dari-sini">
                  {tr("Mulai dari Diagnostic Test", "Start with the Diagnostic Test")}
                </Link>
              }
              variant={latestDiagnostic ? "outline" : "default"}
            />
          </CardContent>
        </Card>
      </div>
    );
  }

  const today = new Date();
  const grouped = new Map<string, typeof plan.items>();
  for (const item of plan.items) {
    const key = item.scheduledDate.toISOString();
    const group = grouped.get(key) ?? [];
    group.push(item);
    grouped.set(key, group);
  }

  const doneCount = plan.items.filter((i) => i.status === "DONE").length;

  return (
    <div className="page-container space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {tr("Rencana Belajar", "Study Plan")}
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {tr(
            `${doneCount} / ${plan.items.length} lesson selesai dalam rencana ini.`,
            `${doneCount} / ${plan.items.length} lessons completed in this plan.`,
          )}
        </p>
      </div>

      {Array.from(grouped.entries()).map(([dateKey, items]) => (
        <Card key={dateKey}>
          <CardHeader>
            <CardTitle className="text-sm font-medium">
              {formatDateHeading(items[0].scheduledDate, today, tr, locale)}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {items.map((item) => (
              <StudyPlanItemRow
                key={item.id}
                itemId={item.id}
                href={`/materi/${item.lesson.module.coursePath.code}/${item.lesson.module.code}/${item.lesson.code}`}
                title={item.lesson.title}
                skillLabel={SKILL_AREA_LABEL[item.lesson.skill]}
                estimatedMinutes={item.lesson.estimatedMinutes}
                reason={
                  item.reason
                    ? localizePlanReason(
                        item.reason,
                        tr,
                        (s) => SKILL_AREA_LABEL[s as SkillArea] ?? s,
                      )
                    : null
                }
                status={item.status}
              />
            ))}
          </CardContent>
        </Card>
      ))}

      <div className="flex flex-col gap-2 sm:flex-row">
        {latestDiagnostic ? (
          <form action={regenerateStudyPlanAction} className="flex-1">
            <Button type="submit" variant="outline" className="w-full">
              {tr("Buat Ulang Rencana", "Regenerate Plan")}
            </Button>
          </form>
        ) : null}
        <Button
          render={
            <Link href="/mulai-dari-sini">
              {tr("Ulangi Diagnostic Test", "Retake Diagnostic Test")}
            </Link>
          }
          variant="ghost"
          className="flex-1"
        />
      </div>
    </div>
  );
}
