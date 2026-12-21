import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AttemptRunner,
  type AttemptQuestionData,
  type AttemptSectionData,
} from "@/components/tryout/attempt-runner";
import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { getLabels } from "@/lib/content/labels";
import { getTr } from "@/lib/i18n/get-tr";
import { sortQuestionsByCode } from "@/lib/content/sort-questions";

export default async function MockTestPage({
  params,
}: {
  params: Promise<{ mockTestCode: string }>;
}) {
  const user = await requireUser();
  const { tr, locale } = await getTr();
  const labels = getLabels(locale);
  const { mockTestCode } = await params;

  const mockTest = await prisma.mockTest.findUnique({
    where: { code: mockTestCode },
    include: {
      blueprint: true,
      packageAsListening: { select: { code: true, title: true } },
      packageAsReading: { select: { code: true, title: true } },
      sections: {
        orderBy: { order: "asc" },
        include: {
          listeningPassage: {
            include: {
              questions: { where: { reviewStatus: "PUBLISHED" } },
            },
          },
          readingPassage: {
            include: {
              questions: { where: { reviewStatus: "PUBLISHED" } },
            },
          },
        },
      },
    },
  });
  if (!mockTest || mockTest.reviewStatus !== "PUBLISHED") notFound();

  // Kunci dan pembahasan tidak pernah ikut ke klien di sini: mode latihan
  // memintanya per soal lewat checkAnswerAction, mode ujian setelah submit.
  // A section with neither passage (or with no published questions) can't
  // be sat — skip it rather than crash on a missing relation.
  const sections: AttemptSectionData[] = mockTest.sections.flatMap((s): AttemptSectionData[] => {
    if (s.listeningPassage) {
      if (s.listeningPassage.questions.length === 0) return [];
      return [
        {
          order: s.order,
          skill: "LISTENING" as const,
          title: s.listeningPassage.title,
          audioUrl: s.listeningPassage.audioUrl,
          paragraphs: null,
          questions: sortQuestionsByCode(s.listeningPassage.questions).map((q) => ({
            code: q.code,
            type: q.type,
            prompt: q.prompt as AttemptQuestionData["prompt"],
            options: q.options as { id: string; text: string }[] | null,
            wordLimit: q.wordLimit,
          })),
        },
      ];
    }
    const readingPassage = s.readingPassage;
    if (!readingPassage || readingPassage.questions.length === 0) return [];
    return [
      {
        order: s.order,
        skill: "READING" as const,
        title: readingPassage.title,
        audioUrl: null,
        paragraphs: readingPassage.paragraphs as { label: string; text: string }[],
        questions: sortQuestionsByCode(readingPassage.questions).map((q) => ({
          code: q.code,
          type: q.type,
          prompt: q.prompt as AttemptQuestionData["prompt"],
          options: q.options as { id: string; text: string }[] | null,
          wordLimit: q.wordLimit,
        })),
      },
    ];
  });

  const latestAttempt = await prisma.attempt.findFirst({
    where: { userId: user.id, mockTestId: mockTest.id },
    orderBy: { startedAt: "desc" },
  });

  const pack = mockTest.packageAsListening ?? mockTest.packageAsReading;

  return (
    <div className="page-container space-y-6 p-4 sm:p-6 lg:p-8">
      <nav
        aria-label={tr("Navigasi halaman", "Breadcrumb")}
        className="text-muted-foreground flex items-center gap-1 text-xs"
      >
        <Link href="/tryout" className="hover:underline">
          Tryout IELTS
        </Link>
        <span>/</span>
        {pack ? (
          <>
            <Link href={`/tryout/paket/${pack.code}`} className="hover:underline">
              {pack.title}
            </Link>
            <span>/</span>
          </>
        ) : null}
        <span>{mockTest.title}</span>
      </nav>

      <Card>
        <CardHeader>
          <CardTitle>{mockTest.title}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-1.5">
          <Badge variant="outline">{labels.readingExamType[mockTest.blueprint.examType]}</Badge>
          <Badge variant="outline">{labels.skill[mockTest.blueprint.skill]}</Badge>
          <Badge variant="outline">
            {Math.round(mockTest.blueprint.totalSeconds / 60)} {tr("menit", "min")}
          </Badge>
        </CardContent>
      </Card>

      {sections.length === 0 ? (
        <Card>
          <CardContent className="text-muted-foreground py-6 text-center text-sm">
            {tr(
              "Tryout ini belum memiliki bagian yang siap dikerjakan. Silakan pilih tryout lain.",
              "This test has no sections ready to take yet. Please choose another test.",
            )}
          </CardContent>
        </Card>
      ) : (
        <AttemptRunner
          mockTestCode={mockTest.code}
          sections={sections}
          latestAttemptId={latestAttempt?.id ?? null}
          minutes={Math.round(mockTest.blueprint.totalSeconds / 60)}
          backHref={pack ? `/tryout/paket/${pack.code}` : "/tryout"}
        />
      )}
    </div>
  );
}
