import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { MOCK_SOURCE } from "@/lib/content/pack-schema";
import { PEDAGOGICAL_LEVEL_LABEL, READING_EXAM_TYPE_LABEL } from "@/lib/content/labels";
import type { ReadingExamType } from "@prisma/client";
import { getTr } from "@/lib/i18n/get-tr";

export const metadata = { title: "Reading Lab" };

const EXAM_TYPE_ORDER: ReadingExamType[] = ["ACADEMIC", "GENERAL_TRAINING"];

export default async function ReadingLabPage() {
  const user = await requireUser();
  const { tr } = await getTr();

  const passages = await prisma.readingPassage.findMany({
    where: { reviewStatus: "PUBLISHED", sourceType: { not: MOCK_SOURCE } },
    orderBy: [{ examType: "asc" }, { title: "asc" }],
    include: { _count: { select: { questions: { where: { reviewStatus: "PUBLISHED" } } } } },
  });

  // Passages this user has already answered at least one question of.
  const attempted = await prisma.questionAttempt.findMany({
    where: { userId: user.id, question: { readingPassageId: { not: null } } },
    distinct: ["questionId"],
    select: { question: { select: { readingPassageId: true } } },
  });
  const donePassageIds = new Set(attempted.map((a) => a.question.readingPassageId));

  const byExamType = new Map<ReadingExamType, typeof passages>();
  for (const p of passages) {
    const group = byExamType.get(p.examType) ?? [];
    group.push(p);
    byExamType.set(p.examType, group);
  }

  return (
    <div className="page-container space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Reading Lab</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {tr(
            "Latih Reading lewat passage asli dengan navigasi paragraf, highlight, dan ulasan berbasis bukti dari teks.",
            "Practise Reading with authentic-style passages, paragraph navigation, highlighting, and evidence-based review from the text.",
          )}
        </p>
      </div>

      {EXAM_TYPE_ORDER.map((examType) => {
        const items = byExamType.get(examType) ?? [];
        return (
          <Card key={examType}>
            <CardHeader>
              <CardTitle className="text-base">{READING_EXAM_TYPE_LABEL[examType]}</CardTitle>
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
                    href={`/reading-lab/${p.code}`}
                    className="border-border hover:border-brand-navy flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 text-sm"
                  >
                    <div>
                      <p className="font-medium">{p.title}</p>
                      <p className="text-muted-foreground text-xs">
                        {PEDAGOGICAL_LEVEL_LABEL[p.level]} · {p.topic} · {p.wordCount}{" "}
                        {tr("kata", "words")} · {p._count.questions} {tr("soal", "questions")}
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
