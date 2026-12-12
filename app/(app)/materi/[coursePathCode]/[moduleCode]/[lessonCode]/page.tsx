import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  LessonTocAside,
  LessonView,
  lessonTocItems,
  type LessonViewData,
} from "@/components/content/lesson-view";
import { LessonActions } from "@/components/content/lesson-actions";
import { LessonQuiz, type QuizQuestionPublic } from "@/components/content/lesson-quiz";
import { LessonViewTracker } from "@/components/content/lesson-view-tracker";
import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { getTr } from "@/lib/i18n/get-tr";
import { sortQuestionsByCode } from "@/lib/content/sort-questions";

export default async function LessonPage({
  params,
}: {
  params: Promise<{ coursePathCode: string; moduleCode: string; lessonCode: string }>;
}) {
  const user = await requireUser();
  const { tr } = await getTr();
  const { coursePathCode, moduleCode, lessonCode } = await params;

  const lesson = await prisma.lesson.findUnique({
    where: { code: lessonCode },
    include: {
      module: { include: { coursePath: true } },
      questions: { where: { reviewStatus: "PUBLISHED" }, orderBy: { code: "asc" } },
      requires: {
        include: {
          prerequisiteLesson: { include: { module: { include: { coursePath: true } } } },
        },
      },
    },
  });

  if (
    !lesson ||
    lesson.reviewStatus !== "PUBLISHED" ||
    lesson.module.code !== moduleCode ||
    lesson.module.coursePath.code !== coursePathCode
  ) {
    notFound();
  }

  const [bookmark, note, progress, siblings] = await Promise.all([
    prisma.bookmark.findUnique({
      where: { userId_lessonId: { userId: user.id, lessonId: lesson.id } },
    }),
    prisma.note.findUnique({
      where: { userId_lessonId: { userId: user.id, lessonId: lesson.id } },
    }),
    prisma.lessonProgress.findUnique({
      where: { userId_lessonId: { userId: user.id, lessonId: lesson.id } },
    }),
    prisma.lesson.findMany({
      where: { moduleId: lesson.moduleId, reviewStatus: "PUBLISHED" },
      orderBy: { order: "asc" },
      select: { code: true, title: true, order: true },
    }),
  ]);

  const currentIndex = siblings.findIndex((s) => s.code === lesson.code);
  const prevLesson = currentIndex > 0 ? siblings[currentIndex - 1] : null;
  const nextLesson =
    currentIndex >= 0 && currentIndex < siblings.length - 1 ? siblings[currentIndex + 1] : null;

  const lessonView: LessonViewData = {
    title: lesson.title,
    level: lesson.level,
    skill: lesson.skill,
    targetBandRange: lesson.targetBandRange,
    estimatedMinutes: lesson.estimatedMinutes,
    objectives: lesson.objectives as string[],
    content: lesson.content as LessonViewData["content"],
  };

  const publicQuestions: QuizQuestionPublic[] = sortQuestionsByCode(lesson.questions).map((q) => ({
    code: q.code,
    type: q.type,
    prompt: q.prompt as { text: string; instructions?: string },
    options: q.options as { id: string; text: string }[] | null,
  }));

  return (
    <div className="page-container space-y-6 p-4 sm:p-6 lg:p-8">
      <LessonViewTracker lessonCode={lesson.code} />

      <nav
        aria-label={tr("Lokasi lesson", "Lesson location")}
        className="text-muted-foreground flex flex-wrap items-center gap-1 text-xs"
      >
        <Link href="/materi" className="hover:underline">
          {tr("Materi", "Materials")}
        </Link>
        <span>/</span>
        <Link href={`/materi/${coursePathCode}`} className="hover:underline">
          {lesson.module.coursePath.title}
        </Link>
        <span>/</span>
        <Link href={`/materi/${coursePathCode}/${moduleCode}`} className="hover:underline">
          {lesson.module.title}
        </Link>
      </nav>

      {lesson.requires.length > 0 ? (
        <Card className="border-brand-amber/30 bg-brand-amber/5">
          <CardContent className="py-3 text-sm">
            <span className="font-medium">{tr("Prasyarat", "Prerequisites")}:</span>{" "}
            {lesson.requires.map((r, i) => {
              const p = r.prerequisiteLesson;
              return (
                <span key={p.id}>
                  {i > 0 ? ", " : null}
                  {p.reviewStatus === "PUBLISHED" ? (
                    <Link
                      href={`/materi/${p.module.coursePath.code}/${p.module.code}/${p.code}`}
                      className="text-link-accent font-medium underline-offset-2 hover:underline"
                    >
                      {p.title}
                    </Link>
                  ) : (
                    p.title
                  )}
                </span>
              );
            })}
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_15rem]">
        <div className="min-w-0 space-y-6">
          <LessonView lesson={lessonView} tr={tr} />

          <Separator />

          <div id="mini-quiz" className="scroll-mt-20">
            <h2 className="mb-3 text-xl font-semibold tracking-tight">Mini-quiz</h2>
            <LessonQuiz questions={publicQuestions} />
          </div>

          <Separator />

          <LessonActions
            lessonCode={lesson.code}
            initialBookmarked={Boolean(bookmark)}
            initialNote={note?.body ?? ""}
            initialCompleted={progress?.status === "COMPLETED"}
          />

          <nav
            aria-label={tr("Navigasi lesson", "Lesson navigation")}
            className="grid gap-3 pt-2 sm:grid-cols-2"
          >
            {prevLesson ? (
              <Link
                href={`/materi/${coursePathCode}/${moduleCode}/${prevLesson.code}`}
                className="border-border hover:border-brand-navy bg-card group flex items-center gap-3 rounded-xl border p-4 transition-colors"
              >
                <ChevronLeft className="text-muted-foreground h-5 w-5 shrink-0" aria-hidden />
                <span className="min-w-0">
                  <span className="text-muted-foreground block text-xs">
                    {tr("Sebelumnya", "Previous")}
                  </span>
                  <span className="block font-medium break-words">{prevLesson.title}</span>
                </span>
              </Link>
            ) : (
              <span className="hidden sm:block" />
            )}
            {nextLesson ? (
              <Link
                href={`/materi/${coursePathCode}/${moduleCode}/${nextLesson.code}`}
                className="bg-brand-navy hover:bg-brand-navy/90 text-brand-navy-foreground flex items-center justify-end gap-3 rounded-xl p-4 text-right transition-colors"
              >
                <span className="min-w-0">
                  <span className="block text-xs opacity-80">{tr("Berikutnya", "Next")}</span>
                  <span className="block font-medium break-words">{nextLesson.title}</span>
                </span>
                <ChevronRight className="h-5 w-5 shrink-0" aria-hidden />
              </Link>
            ) : null}
          </nav>
        </div>
        <aside className="hidden xl:block">
          <LessonTocAside
            items={[
              ...lessonTocItems(lessonView.content, tr),
              { id: "mini-quiz", label: "Mini-quiz" },
            ]}
            tr={tr}
          />
        </aside>
      </div>
    </div>
  );
}
