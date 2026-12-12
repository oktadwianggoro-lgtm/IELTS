import { FileQuestion } from "lucide-react";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { ListeningPassagePlayer } from "@/components/listening/listening-passage-player";
import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { getLabels } from "@/lib/content/labels";
import type { QuizQuestionPublic } from "@/components/content/question-input";
import { getTr } from "@/lib/i18n/get-tr";
import { sortQuestionsByCode } from "@/lib/content/sort-questions";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader, PageShell } from "@/components/layout/page-header";

export default async function ListeningPassagePage({
  params,
}: {
  params: Promise<{ passageCode: string }>;
}) {
  await requireUser();
  const { tr, locale } = await getTr();
  const labels = getLabels(locale);
  const { passageCode } = await params;

  const passage = await prisma.listeningPassage.findUnique({
    where: { code: passageCode },
    include: { questions: { where: { reviewStatus: "PUBLISHED" } } },
  });

  if (!passage || passage.reviewStatus !== "PUBLISHED") notFound();

  // Never include `script` (the transcript) here — it only reaches the
  // client after checkListeningAnswersAction grades the attempt, and even
  // then only in practice mode. See D-031.
  const publicQuestions: QuizQuestionPublic[] = sortQuestionsByCode(passage.questions).map((q) => ({
    code: q.code,
    type: q.type,
    prompt: q.prompt as { text: string; instructions?: string },
    options: q.options as { id: string; text: string }[] | null,
  }));

  return (
    <PageShell width="narrow">
      <PageHeader
        breadcrumbs={[{ label: "Listening Lab", href: "/listening-lab" }, { label: passage.title }]}
        title={passage.title}
      >
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline">{labels.listeningSection[passage.section]}</Badge>
          <Badge variant="outline">{labels.level[passage.level]}</Badge>
          <Badge variant="outline">{passage.accent}</Badge>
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
        <ListeningPassagePlayer
          passageCode={passage.code}
          audioUrl={passage.audioUrl}
          questions={publicQuestions}
        />
      )}
    </PageShell>
  );
}
