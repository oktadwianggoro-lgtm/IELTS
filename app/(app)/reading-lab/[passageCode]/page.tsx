import { FileQuestion } from "lucide-react";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { ReadingPassageWorkspace } from "@/components/reading/reading-passage-workspace";
import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { PEDAGOGICAL_LEVEL_LABEL, READING_EXAM_TYPE_LABEL } from "@/lib/content/labels";
import type { QuizQuestionPublic } from "@/components/content/question-input";
import { getTr } from "@/lib/i18n/get-tr";
import { sortQuestionsByCode } from "@/lib/content/sort-questions";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader, PageShell } from "@/components/layout/page-header";

export default async function ReadingPassagePage({
  params,
}: {
  params: Promise<{ passageCode: string }>;
}) {
  await requireUser();
  const { tr } = await getTr();
  const { passageCode } = await params;

  const passage = await prisma.readingPassage.findUnique({
    where: { code: passageCode },
    include: { questions: { where: { reviewStatus: "PUBLISHED" } } },
  });

  if (!passage || passage.reviewStatus !== "PUBLISHED") notFound();

  const paragraphs = passage.paragraphs as { label: string; text: string }[];

  // Never include `evidence`/`answerKey` here — those only reach the client
  // after checkReadingAnswersAction grades the attempt. See D-034.
  const publicQuestions: (QuizQuestionPublic & { wordLimit: number | null })[] =
    sortQuestionsByCode(passage.questions).map((q) => ({
      code: q.code,
      type: q.type,
      prompt: q.prompt as { text: string; instructions?: string },
      options: q.options as { id: string; text: string }[] | null,
      wordLimit: q.wordLimit,
    }));

  return (
    <PageShell>
      <PageHeader
        breadcrumbs={[{ label: "Reading Lab", href: "/reading-lab" }, { label: passage.title }]}
        title={passage.title}
      >
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline">{READING_EXAM_TYPE_LABEL[passage.examType]}</Badge>
          <Badge variant="outline">{PEDAGOGICAL_LEVEL_LABEL[passage.level]}</Badge>
          <Badge variant="outline">{passage.topic}</Badge>
          <Badge variant="outline">
            {passage.wordCount} {tr("kata", "words")}
          </Badge>
        </div>
      </PageHeader>

      {publicQuestions.length === 0 ? (
        <EmptyState
          icon={FileQuestion}
          title={tr(
            "Belum ada soal untuk passage ini.",
            "There are no questions for this passage yet.",
          )}
        />
      ) : (
        <ReadingPassageWorkspace
          passageCode={passage.code}
          paragraphs={paragraphs}
          questions={publicQuestions}
        />
      )}
    </PageShell>
  );
}
