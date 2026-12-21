import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { MOCK_SOURCE } from "@/lib/content/pack-schema";
import { getLabels } from "@/lib/content/labels";
import type { ListeningSection } from "@prisma/client";
import { getTr } from "@/lib/i18n/get-tr";

export const metadata = { title: "Listening Lab" };

const SECTION_ORDER: ListeningSection[] = ["SECTION_1", "SECTION_2", "SECTION_3", "SECTION_4"];

export default async function ListeningLabPage() {
  const user = await requireUser();
  const { tr, locale } = await getTr();
  const labels = getLabels(locale);

  const passages = await prisma.listeningPassage.findMany({
    where: { reviewStatus: "PUBLISHED", sourceType: { not: MOCK_SOURCE } },
    orderBy: [{ section: "asc" }, { title: "asc" }],
    include: { _count: { select: { questions: { where: { reviewStatus: "PUBLISHED" } } } } },
  });

  // Passages this user has already answered at least one question of.
  const attempted = await prisma.questionAttempt.findMany({
    where: { userId: user.id, question: { listeningPassageId: { not: null } } },
    distinct: ["questionId"],
    select: { question: { select: { listeningPassageId: true } } },
  });
  const donePassageIds = new Set(attempted.map((a) => a.question.listeningPassageId));

  const bySection = new Map<ListeningSection, typeof passages>();
  for (const p of passages) {
    const group = bySection.get(p.section) ?? [];
    group.push(p);
    bySection.set(p.section, group);
  }

  return (
    <div className="page-container space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Listening Lab</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {tr(
            "Latih Listening lewat audio asli dengan transkrip yang baru terbuka setelah Anda menjawab.",
            "Practise Listening with real audio; the transcript only opens after you answer.",
          )}
        </p>
      </div>

      {SECTION_ORDER.map((section) => {
        const items = bySection.get(section) ?? [];
        return (
          <Card key={section}>
            <CardHeader>
              <CardTitle className="text-base">{labels.listeningSection[section]}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 lg:grid-cols-2">
              {items.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  {tr("Segera tersedia.", "Coming soon.")}
                </p>
              ) : (
                items.map((p) => (
                  <Link
                    key={p.id}
                    href={`/listening-lab/${p.code}`}
                    className="border-border hover:border-brand-navy flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 text-sm"
                  >
                    <div>
                      <p className="font-medium">{p.title}</p>
                      <p className="text-muted-foreground text-xs">
                        {labels.level[p.level]} · {p.accent} · {Math.round(p.durationSeconds / 60)}{" "}
                        {tr("menit", "min")} · {p._count.questions} {tr("soal", "questions")}
                      </p>
                    </div>
                    {donePassageIds.has(p.id) ? (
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
