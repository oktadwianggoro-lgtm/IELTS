import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { PEDAGOGICAL_LEVEL_LABEL, WRITING_TASK_TYPE_LABEL } from "@/lib/content/labels";
import type { WritingTaskType } from "@prisma/client";
import { getTr } from "@/lib/i18n/get-tr";

export const metadata = { title: "Writing Lab" };

const TASK_TYPE_ORDER: WritingTaskType[] = ["TASK1_ACADEMIC", "TASK1_GENERAL_TRAINING", "TASK2"];

export default async function WritingLabPage() {
  const user = await requireUser();
  const { tr } = await getTr();

  const [tasks, submissionCounts] = await Promise.all([
    prisma.writingTask.findMany({
      where: { reviewStatus: "PUBLISHED" },
      orderBy: [{ taskType: "asc" }, { title: "asc" }],
    }),
    prisma.writingSubmission.groupBy({
      by: ["writingTaskId"],
      where: { userId: user.id, status: "SUBMITTED" },
      _count: { _all: true },
    }),
  ]);

  const submittedCountByTaskId = new Map(
    submissionCounts.map((s) => [s.writingTaskId, s._count._all]),
  );

  const byTaskType = new Map<WritingTaskType, typeof tasks>();
  for (const t of tasks) {
    const group = byTaskType.get(t.taskType) ?? [];
    group.push(t);
    byTaskType.set(t.taskType, group);
  }

  return (
    <div className="page-container space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Writing Lab</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {tr(
            "Latih Task 1 dan Task 2 dengan outline, timer, autosave draft, dan self-assessment berbasis 4 kriteria IELTS Writing.",
            "Practise Task 1 and Task 2 with an outline, timer, draft autosave, and self-assessment based on the 4 IELTS Writing criteria.",
          )}
        </p>
      </div>

      {TASK_TYPE_ORDER.map((taskType) => {
        const items = byTaskType.get(taskType) ?? [];
        return (
          <Card key={taskType}>
            <CardHeader>
              <CardTitle className="text-base">{WRITING_TASK_TYPE_LABEL[taskType]}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 lg:grid-cols-2">
              {items.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  {tr("Segera tersedia.", "Coming soon.")}
                </p>
              ) : (
                items.map((t) => (
                  <Link
                    key={t.id}
                    href={`/writing-lab/${t.code}`}
                    className="border-border hover:border-brand-navy flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 text-sm"
                  >
                    <div>
                      <p className="font-medium">{t.title}</p>
                      <p className="text-muted-foreground text-xs">
                        {PEDAGOGICAL_LEVEL_LABEL[t.level]} · min. {t.minWords} {tr("kata", "words")}{" "}
                        · {t.suggestedMinutes} {tr("menit", "min")}
                        {(submittedCountByTaskId.get(t.id) ?? 0) > 0
                          ? tr(
                              ` · ${submittedCountByTaskId.get(t.id)}x dikerjakan`,
                              ` · done ${submittedCountByTaskId.get(t.id)}x`,
                            )
                          : ""}
                      </p>
                    </div>
                    {(submittedCountByTaskId.get(t.id) ?? 0) > 0 ? (
                      <Badge variant="secondary">{tr("Sudah dikerjakan", "Done")}</Badge>
                    ) : (
                      <Badge variant="outline">{tr("Mulai", "Start")}</Badge>
                    )}
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
