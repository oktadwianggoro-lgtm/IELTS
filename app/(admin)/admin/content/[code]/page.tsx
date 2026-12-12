import { notFound } from "next/navigation";
import { PageHeader, PageShell } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { LessonView, type LessonViewData } from "@/components/content/lesson-view";
import { StatusTransitionButtons } from "@/components/content/status-transition-buttons";
import {
  transitionLessonStatusAction,
  transitionListeningPassageStatusAction,
  transitionMockTestStatusAction,
  transitionReadingPassageStatusAction,
  transitionSpeakingPromptStatusAction,
  transitionWritingTaskStatusAction,
} from "./actions";
import { requireRole } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { contentStatusLabel, getLabels } from "@/lib/content/labels";
import { getTr } from "@/lib/i18n/get-tr";
import { intlLocale, type Tr } from "@/lib/i18n/tr";
import { getQuestionStats, type QuestionStats } from "@/lib/analytics/question-stats";
import { sortQuestionsByCode } from "@/lib/content/sort-questions";

function QuestionListPreview({
  questions,
  stats,
  tr,
}: {
  questions: {
    id: string;
    code: string;
    prompt: unknown;
    options: unknown;
    answerKey: unknown;
    explanation: string;
    evidence?: string | null;
    wordLimit?: number | null;
  }[];
  stats: Map<string, QuestionStats>;
  tr: Tr;
}) {
  return (
    <>
      {/* Prisma's `orderBy: { code }` is a text sort (Q10 before Q2). */}
      {sortQuestionsByCode(questions).map((q, i) => {
        const prompt = q.prompt as { text: string; instructions?: string };
        const options = q.options as { id: string; text: string }[] | null;
        const stat = stats.get(q.id);
        return (
          <div key={q.id} className="border-border rounded-md border p-3 text-sm">
            <p className="font-medium">
              {i + 1}. {prompt.text}
              {q.wordLimit ? (
                <span className="text-muted-foreground font-normal">
                  {" "}
                  ({tr("maks.", "max.")} {q.wordLimit} {tr("kata", "words")})
                </span>
              ) : null}
            </p>
            {prompt.instructions ? (
              <p className="text-muted-foreground text-xs">{prompt.instructions}</p>
            ) : null}
            {options ? (
              <ul className="mt-2 list-disc space-y-0.5 pl-5">
                {options.map((o) => (
                  <li key={o.id}>
                    {o.id}. {o.text}
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="text-muted-foreground mt-2 text-xs">
              {tr("Jawaban", "Answer")}: {JSON.stringify(q.answerKey)} — {q.explanation}
            </p>
            {q.evidence ? (
              <p className="text-muted-foreground mt-1 text-xs">
                {tr("Bukti", "Evidence")}: {q.evidence}
              </p>
            ) : null}
            {stat ? (
              <p className="text-muted-foreground mt-2 text-xs">
                {stat.attempts === 0
                  ? tr("Belum ada percobaan", "No attempts yet")
                  : tr(
                      `${stat.correctPct}% benar dari ${stat.attempts} percobaan`,
                      `${stat.correctPct}% correct from ${stat.attempts} attempt(s)`,
                    ) +
                    (stat.avgTimeSeconds !== null
                      ? ` · ${tr("rata-rata", "avg.")} ${stat.avgTimeSeconds}s`
                      : "")}
                {stat.openReportCount > 0 ? (
                  <span className="text-destructive">
                    {" "}
                    · {stat.openReportCount} {tr("laporan terbuka", "open report(s)")}
                  </span>
                ) : null}
              </p>
            ) : null}
          </div>
        );
      })}
    </>
  );
}

export default async function AdminContentDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  await requireRole(["ADMIN", "TEACHER"]);
  const { code } = await params;
  const { tr, locale } = await getTr();
  const L = getLabels(locale);
  const dl = intlLocale(locale);

  const lesson = await prisma.lesson.findUnique({
    where: { code },
    include: {
      module: { include: { coursePath: true } },
      questions: { orderBy: { code: "asc" } },
      reviewedBy: { select: { name: true, email: true } },
    },
  });

  if (lesson) {
    const lessonView: LessonViewData = {
      title: lesson.title,
      level: lesson.level,
      skill: lesson.skill,
      targetBandRange: lesson.targetBandRange,
      estimatedMinutes: lesson.estimatedMinutes,
      objectives: lesson.objectives as string[],
      content: lesson.content as LessonViewData["content"],
    };
    const questionStats = await getQuestionStats(lesson.questions.map((q) => q.id));

    return (
      <PageShell>
        <PageHeader
          breadcrumbs={[
            { label: tr("Konten", "Content"), href: "/admin/content" },
            { label: "Lesson", href: "/admin/content" },
            { label: lesson.code },
          ]}
          title={lesson.code}
          description={lesson.title}
        />
        <Card>
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center gap-2">
              {tr("Status & Metadata", "Status & Metadata")}
              <Badge>{contentStatusLabel(lesson.reviewStatus, locale)}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="text-muted-foreground grid grid-cols-2 gap-2">
              <p>
                {tr("Jalur", "Path")}: {lesson.module.coursePath.title}
              </p>
              <p>Module: {lesson.module.title}</p>
              <p>
                {tr("Versi konten", "Content version")}: {lesson.contentVersion}
              </p>
              <p>
                {tr("Terakhir diperbarui", "Last updated")}:{" "}
                {lesson.lastUpdatedAt.toLocaleString(dl)}
              </p>
              {lesson.reviewedBy ? (
                <p className="col-span-2">
                  {tr("Ditinjau oleh", "Reviewed by")}:{" "}
                  {lesson.reviewedBy.name ?? lesson.reviewedBy.email} {tr("pada", "on")}{" "}
                  {lesson.reviewedAt?.toLocaleString(dl)}
                </p>
              ) : null}
              {lesson.sourceNotes ? (
                <p className="col-span-2">
                  {tr("Catatan sumber", "Source notes")}: {lesson.sourceNotes}
                </p>
              ) : null}
            </div>
            <Separator />
            <StatusTransitionButtons
              code={lesson.code}
              currentStatus={lesson.reviewStatus}
              onTransition={transitionLessonStatusAction}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{tr("Pratinjau Siswa", "Student Preview")}</CardTitle>
          </CardHeader>
          <CardContent>
            <LessonView lesson={lessonView} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Mini-quiz ({lesson.questions.length} {tr("soal", "questions")})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <QuestionListPreview questions={lesson.questions} stats={questionStats} tr={tr} />
          </CardContent>
        </Card>
      </PageShell>
    );
  }

  const passage = await prisma.listeningPassage.findUnique({
    where: { code },
    include: {
      questions: { orderBy: { code: "asc" } },
      reviewedBy: { select: { name: true, email: true } },
    },
  });

  if (passage) {
    const script = passage.script as { speaker: string; text: string }[];
    const questionStats = await getQuestionStats(passage.questions.map((q) => q.id));

    return (
      <PageShell width="narrow">
        <PageHeader
          breadcrumbs={[
            { label: tr("Konten", "Content"), href: "/admin/content" },
            { label: "Listening", href: "/admin/content?jenis=listening" },
            { label: passage.code },
          ]}
          title={passage.code}
          description={passage.title}
        />
        <Card>
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center gap-2">
              {tr("Status & Metadata", "Status & Metadata")}
              <Badge>{contentStatusLabel(passage.reviewStatus, locale)}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="text-muted-foreground grid grid-cols-2 gap-2">
              <p>Part: {L.listeningSection[passage.section]}</p>
              <p>Level: {L.level[passage.level]}</p>
              <p>
                {tr("Aksen", "Accent")}: {passage.accent}
              </p>
              <p>
                {tr("Durasi", "Duration")}: {Math.round(passage.durationSeconds / 60)}{" "}
                {tr("menit", "min")}
              </p>
              <p>
                {tr("Versi konten", "Content version")}: {passage.contentVersion}
              </p>
              <p>
                {tr("Terakhir diperbarui", "Last updated")}:{" "}
                {passage.lastUpdatedAt.toLocaleString(dl)}
              </p>
              {passage.reviewedBy ? (
                <p className="col-span-2">
                  {tr("Ditinjau oleh", "Reviewed by")}:{" "}
                  {passage.reviewedBy.name ?? passage.reviewedBy.email} {tr("pada", "on")}{" "}
                  {passage.reviewedAt?.toLocaleString(dl)}
                </p>
              ) : null}
              {passage.sourceNotes ? (
                <p className="col-span-2">
                  {tr("Catatan sumber", "Source notes")}: {passage.sourceNotes}
                </p>
              ) : null}
            </div>
            <Separator />
            <StatusTransitionButtons
              code={passage.code}
              currentStatus={passage.reviewStatus}
              onTransition={transitionListeningPassageStatusAction}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {tr("Audio & Transkrip", "Audio & Transcript")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <audio controls src={passage.audioUrl} className="w-full" />
            <div className="space-y-1">
              {script.map((turn, i) => (
                <p key={i}>
                  <span className="font-medium">{turn.speaker}:</span> {turn.text}
                </p>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {tr("Soal", "Questions")} ({passage.questions.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <QuestionListPreview questions={passage.questions} stats={questionStats} tr={tr} />
          </CardContent>
        </Card>
      </PageShell>
    );
  }

  const readingPassage = await prisma.readingPassage.findUnique({
    where: { code },
    include: {
      questions: { orderBy: { code: "asc" } },
      reviewedBy: { select: { name: true, email: true } },
    },
  });

  if (readingPassage) {
    const paragraphs = readingPassage.paragraphs as { label: string; text: string }[];
    const questionStats = await getQuestionStats(readingPassage.questions.map((q) => q.id));

    return (
      <PageShell width="narrow">
        <PageHeader
          breadcrumbs={[
            { label: tr("Konten", "Content"), href: "/admin/content" },
            { label: "Reading", href: "/admin/content?jenis=reading" },
            { label: readingPassage.code },
          ]}
          title={readingPassage.code}
          description={readingPassage.title}
        />
        <Card>
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center gap-2">
              {tr("Status & Metadata", "Status & Metadata")}
              <Badge>{contentStatusLabel(readingPassage.reviewStatus, locale)}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="text-muted-foreground grid grid-cols-2 gap-2">
              <p>Exam type: {readingPassage.examType}</p>
              <p>Level: {L.level[readingPassage.level]}</p>
              <p>
                {tr("Topik", "Topic")}: {readingPassage.topic}
              </p>
              <p>
                {tr("Jumlah kata", "Word count")}: {readingPassage.wordCount}
              </p>
              <p>
                {tr("Versi konten", "Content version")}: {readingPassage.contentVersion}
              </p>
              <p>
                {tr("Terakhir diperbarui", "Last updated")}:{" "}
                {readingPassage.lastUpdatedAt.toLocaleString(dl)}
              </p>
              {readingPassage.reviewedBy ? (
                <p className="col-span-2">
                  {tr("Ditinjau oleh", "Reviewed by")}:{" "}
                  {readingPassage.reviewedBy.name ?? readingPassage.reviewedBy.email}{" "}
                  {tr("pada", "on")} {readingPassage.reviewedAt?.toLocaleString(dl)}
                </p>
              ) : null}
              {readingPassage.sourceNotes ? (
                <p className="col-span-2">
                  {tr("Catatan sumber", "Source notes")}: {readingPassage.sourceNotes}
                </p>
              ) : null}
            </div>
            <Separator />
            <StatusTransitionButtons
              code={readingPassage.code}
              currentStatus={readingPassage.reviewStatus}
              onTransition={transitionReadingPassageStatusAction}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Passage</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {paragraphs.map((p) => (
              <p key={p.label}>
                <span className="font-medium">{p.label}.</span> {p.text}
              </p>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {tr("Soal", "Questions")} ({readingPassage.questions.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <QuestionListPreview
              questions={readingPassage.questions}
              stats={questionStats}
              tr={tr}
            />
          </CardContent>
        </Card>
      </PageShell>
    );
  }

  const writingTask = await prisma.writingTask.findUnique({
    where: { code },
    include: { reviewedBy: { select: { name: true, email: true } } },
  });

  if (writingTask) {
    const visualData = writingTask.visualData as {
      type: "table";
      headers: string[];
      rows: string[][];
    } | null;
    const checklistItems = writingTask.checklistItems as string[];

    return (
      <PageShell width="narrow">
        <PageHeader
          breadcrumbs={[
            { label: tr("Konten", "Content"), href: "/admin/content" },
            { label: "Writing", href: "/admin/content?jenis=writing" },
            { label: writingTask.code },
          ]}
          title={writingTask.code}
          description={writingTask.title}
        />
        <Card>
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center gap-2">
              {tr("Status & Metadata", "Status & Metadata")}
              <Badge>{contentStatusLabel(writingTask.reviewStatus, locale)}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="text-muted-foreground grid grid-cols-2 gap-2">
              <p>Task type: {writingTask.taskType}</p>
              <p>Level: {L.level[writingTask.level]}</p>
              <p>
                {tr("Min. kata", "Min. words")}: {writingTask.minWords}
              </p>
              <p>
                {tr("Durasi disarankan", "Suggested time")}: {writingTask.suggestedMinutes}{" "}
                {tr("menit", "min")}
              </p>
              <p>
                {tr("Versi konten", "Content version")}: {writingTask.contentVersion}
              </p>
              <p>
                {tr("Terakhir diperbarui", "Last updated")}:{" "}
                {writingTask.lastUpdatedAt.toLocaleString(dl)}
              </p>
              {writingTask.reviewedBy ? (
                <p className="col-span-2">
                  {tr("Ditinjau oleh", "Reviewed by")}:{" "}
                  {writingTask.reviewedBy.name ?? writingTask.reviewedBy.email} {tr("pada", "on")}{" "}
                  {writingTask.reviewedAt?.toLocaleString(dl)}
                </p>
              ) : null}
              {writingTask.sourceNotes ? (
                <p className="col-span-2">
                  {tr("Catatan sumber", "Source notes")}: {writingTask.sourceNotes}
                </p>
              ) : null}
            </div>
            <Separator />
            <StatusTransitionButtons
              code={writingTask.code}
              currentStatus={writingTask.reviewStatus}
              onTransition={transitionWritingTaskStatusAction}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Prompt</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm whitespace-pre-line">
            {writingTask.prompt}
            {visualData ? (
              <table className="mt-3 w-full border-collapse text-sm">
                <thead>
                  <tr>
                    {visualData.headers.map((h) => (
                      <th key={h} className="border-border border p-2 text-left">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visualData.rows.map((row, i) => (
                    <tr key={i}>
                      {row.map((cell, j) => (
                        <td key={j} className="border-border border p-2">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Sample Answer</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm whitespace-pre-line">
            {writingTask.sampleAnswer}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Checklist Self-Assessment</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {checklistItems.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </PageShell>
    );
  }

  const speakingPrompt = await prisma.speakingPrompt.findUnique({
    where: { code },
    include: { reviewedBy: { select: { name: true, email: true } } },
  });

  if (speakingPrompt) {
    const cueCardPoints = speakingPrompt.cueCardPoints as string[] | null;
    const followUpQuestions = speakingPrompt.followUpQuestions as string[];
    const speakingChecklistItems = speakingPrompt.checklistItems as string[];

    return (
      <PageShell width="narrow">
        <PageHeader
          breadcrumbs={[
            { label: tr("Konten", "Content"), href: "/admin/content" },
            { label: "Speaking", href: "/admin/content?jenis=speaking" },
            { label: speakingPrompt.code },
          ]}
          title={speakingPrompt.code}
          description={speakingPrompt.title}
        />
        <Card>
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center gap-2">
              {tr("Status & Metadata", "Status & Metadata")}
              <Badge>{contentStatusLabel(speakingPrompt.reviewStatus, locale)}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="text-muted-foreground grid grid-cols-2 gap-2">
              <p>Part: {L.speakingPart[speakingPrompt.part]}</p>
              <p>Level: {L.level[speakingPrompt.level]}</p>
              <p>
                {tr("Topik", "Topic")}: {speakingPrompt.topic}
              </p>
              <p>
                {tr("Persiapan/bicara", "Prep/speaking")}: {speakingPrompt.prepSeconds}s /{" "}
                {speakingPrompt.responseSeconds}s
              </p>
              <p>
                {tr("Versi konten", "Content version")}: {speakingPrompt.contentVersion}
              </p>
              <p>
                {tr("Terakhir diperbarui", "Last updated")}:{" "}
                {speakingPrompt.lastUpdatedAt.toLocaleString(dl)}
              </p>
              {speakingPrompt.reviewedBy ? (
                <p className="col-span-2">
                  {tr("Ditinjau oleh", "Reviewed by")}:{" "}
                  {speakingPrompt.reviewedBy.name ?? speakingPrompt.reviewedBy.email}{" "}
                  {tr("pada", "on")} {speakingPrompt.reviewedAt?.toLocaleString(dl)}
                </p>
              ) : null}
              {speakingPrompt.sourceNotes ? (
                <p className="col-span-2">
                  {tr("Catatan sumber", "Source notes")}: {speakingPrompt.sourceNotes}
                </p>
              ) : null}
            </div>
            <Separator />
            <StatusTransitionButtons
              code={speakingPrompt.code}
              currentStatus={speakingPrompt.reviewStatus}
              onTransition={transitionSpeakingPromptStatusAction}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Prompt</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>{speakingPrompt.promptText}</p>
            {cueCardPoints && cueCardPoints.length > 0 ? (
              <ul className="list-disc space-y-1 pl-5">
                {cueCardPoints.map((point, i) => (
                  <li key={i}>{point}</li>
                ))}
              </ul>
            ) : null}
            {followUpQuestions.length > 0 ? (
              <ol className="list-decimal space-y-1 pl-5">
                {followUpQuestions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ol>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Model Answer</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm whitespace-pre-line">
            {speakingPrompt.modelAnswer}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Checklist Self-Assessment</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {speakingChecklistItems.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </PageShell>
    );
  }

  const mockTest = await prisma.mockTest.findUnique({
    where: { code },
    include: {
      blueprint: true,
      reviewedBy: { select: { name: true, email: true } },
      sections: {
        orderBy: { order: "asc" },
        include: {
          listeningPassage: { select: { code: true, title: true } },
          readingPassage: { select: { code: true, title: true } },
        },
      },
    },
  });

  if (!mockTest) notFound();

  return (
    <PageShell width="narrow">
      <PageHeader
        breadcrumbs={[
          { label: tr("Konten", "Content"), href: "/admin/content" },
          { label: "Mock Test", href: "/admin/content?jenis=mock" },
          { label: mockTest.code },
        ]}
        title={mockTest.code}
        description={mockTest.title}
      />
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2">
            {tr("Status & Metadata", "Status & Metadata")}
            <Badge>{contentStatusLabel(mockTest.reviewStatus, locale)}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="text-muted-foreground grid grid-cols-2 gap-2">
            <p>Exam type: {mockTest.blueprint.examType}</p>
            <p>Skill: {mockTest.blueprint.skill}</p>
            <p>Kind: {mockTest.blueprint.kind}</p>
            <p>
              {tr("Durasi", "Duration")}: {Math.round(mockTest.blueprint.totalSeconds / 60)}{" "}
              {tr("menit", "min")}
            </p>
            <p>
              {tr("Versi konten", "Content version")}: {mockTest.contentVersion}
            </p>
            <p>
              {tr("Terakhir diperbarui", "Last updated")}:{" "}
              {mockTest.lastUpdatedAt.toLocaleString(dl)}
            </p>
            {mockTest.reviewedBy ? (
              <p className="col-span-2">
                {tr("Ditinjau oleh", "Reviewed by")}:{" "}
                {mockTest.reviewedBy.name ?? mockTest.reviewedBy.email} {tr("pada", "on")}{" "}
                {mockTest.reviewedAt?.toLocaleString(dl)}
              </p>
            ) : null}
            <p className="col-span-2">{mockTest.blueprint.description}</p>
          </div>
          <Separator />
          <StatusTransitionButtons
            code={mockTest.code}
            currentStatus={mockTest.reviewStatus}
            onTransition={transitionMockTestStatusAction}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Sections ({mockTest.sections.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {mockTest.sections.map((s) => {
            const passage = s.listeningPassage ?? s.readingPassage;
            return (
              <p key={s.id}>
                {s.order}. {passage?.title} ({passage?.code})
              </p>
            );
          })}
        </CardContent>
      </Card>
    </PageShell>
  );
}
