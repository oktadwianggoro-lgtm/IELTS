import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { SpeakingPromptWorkspace } from "@/components/speaking/speaking-prompt-workspace";
import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { PEDAGOGICAL_LEVEL_LABEL, SPEAKING_PART_LABEL } from "@/lib/content/labels";
import { getTr } from "@/lib/i18n/get-tr";
import { PageHeader, PageShell } from "@/components/layout/page-header";

export default async function SpeakingPromptPage({
  params,
}: {
  params: Promise<{ promptCode: string }>;
}) {
  const user = await requireUser();
  const { tr } = await getTr();
  const { promptCode } = await params;

  const prompt = await prisma.speakingPrompt.findUnique({ where: { code: promptCode } });
  if (!prompt || prompt.reviewStatus !== "PUBLISHED") notFound();

  const latestSubmission = await prisma.speakingSubmission.findFirst({
    where: { userId: user.id, speakingPromptId: prompt.id },
    orderBy: { createdAt: "desc" },
    include: { recording: true },
  });

  // Same D-021/D-034/D-035 principle as every other lab: model
  // answer/checklist only ever leave the server once this attempt is
  // actually COMPLETED.
  const revealed = latestSubmission?.status === "COMPLETED";

  return (
    <PageShell width="narrow">
      <PageHeader
        breadcrumbs={[{ label: "Speaking Lab", href: "/speaking-lab" }, { label: prompt.title }]}
        title={prompt.title}
      >
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline">{SPEAKING_PART_LABEL[prompt.part]}</Badge>
          <Badge variant="outline">{PEDAGOGICAL_LEVEL_LABEL[prompt.level]}</Badge>
          {prompt.prepSeconds > 0 ? (
            <Badge variant="outline">
              {prompt.prepSeconds}s {tr("persiapan", "preparation")}
            </Badge>
          ) : null}
          <Badge variant="outline">
            {prompt.responseSeconds}s {tr("bicara", "speaking")}
          </Badge>
        </div>
      </PageHeader>

      <SpeakingPromptWorkspace
        promptCode={prompt.code}
        promptText={prompt.promptText}
        cueCardPoints={prompt.cueCardPoints as string[] | null}
        followUpQuestions={prompt.followUpQuestions as string[]}
        prepSeconds={prompt.prepSeconds}
        responseSeconds={prompt.responseSeconds}
        initialSubmission={
          latestSubmission
            ? {
                id: latestSubmission.id,
                status: latestSubmission.status,
                fallbackText: latestSubmission.fallbackText ?? "",
                recording: latestSubmission.recording
                  ? {
                      id: latestSubmission.recording.id,
                      mimeType: latestSubmission.recording.mimeType,
                    }
                  : null,
                selfAssessment:
                  (latestSubmission.selfAssessment as Record<string, boolean> | null) ?? null,
              }
            : null
        }
        revealedModelAnswer={revealed ? prompt.modelAnswer : null}
        revealedChecklist={revealed ? (prompt.checklistItems as string[]) : null}
      />
    </PageShell>
  );
}
