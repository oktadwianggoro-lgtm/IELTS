import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MistakeReviewSession } from "@/components/mistake-book/mistake-review-session";
import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { MOCK_SOURCE } from "@/lib/content/pack-schema";
import { SKILL_AREA_LABEL } from "@/lib/content/labels";
import { getTr } from "@/lib/i18n/get-tr";
import type { SkillArea } from "@prisma/client";

const REVIEW_BATCH_SIZE = 20;

export default async function BukuKesalahanPage() {
  const user = await requireUser();
  const { tr } = await getTr();
  const now = new Date();

  const [dueEntries, totalActive, allEntriesForStats] = await Promise.all([
    prisma.mistakeBookEntry.findMany({
      where: { userId: user.id, nextReviewAt: { lte: now } },
      orderBy: { nextReviewAt: "asc" },
      take: REVIEW_BATCH_SIZE,
      include: {
        question: {
          include: {
            listeningPassage: {
              select: {
                code: true,
                title: true,
                sourceType: true,
                mockTestSections: { select: { mockTest: { select: { code: true } } }, take: 1 },
              },
            },
            readingPassage: {
              select: {
                code: true,
                title: true,
                sourceType: true,
                mockTestSections: { select: { mockTest: { select: { code: true } } }, take: 1 },
              },
            },
          },
        },
      },
    }),
    prisma.mistakeBookEntry.count({ where: { userId: user.id } }),
    prisma.mistakeBookEntry.findMany({
      where: { userId: user.id },
      select: { question: { select: { skill: true } } },
    }),
  ]);

  const skillCounts = new Map<SkillArea, number>();
  for (const entry of allEntriesForStats) {
    const skill = entry.question.skill;
    skillCounts.set(skill, (skillCounts.get(skill) ?? 0) + 1);
  }
  const recurringSkills = Array.from(skillCounts.entries()).sort((a, b) => b[1] - a[1]);

  // Listening/Reading questions only make sense with their audio/passage,
  // which this text-only flashcard can't show (same rule as Latihan Harian,
  // D-030/D-034) — send those back to their lab instead.
  const passageEntries = dueEntries.filter(
    (e) => e.question.listeningPassage || e.question.readingPassage,
  );
  const labLinks = new Map<string, { href: string; title: string; lab: string; count: number }>();
  for (const e of passageEntries) {
    const lp = e.question.listeningPassage;
    const rp = e.question.readingPassage;
    const passage = (lp ?? rp)!;
    const isMock = passage.sourceType === MOCK_SOURCE;
    const href = isMock
      ? `/tryout/${passage.mockTestSections[0]?.mockTest.code}`
      : lp
        ? `/listening-lab/${lp.code}`
        : `/reading-lab/${passage.code}`;
    const prev = labLinks.get(href);
    labLinks.set(href, {
      href,
      title: (lp ?? rp)!.title,
      lab: isMock ? tr("Paket tryout", "Mock test pack") : lp ? "Listening Lab" : "Reading Lab",
      count: (prev?.count ?? 0) + 1,
    });
  }

  const reviewItems = dueEntries
    .filter((e) => !e.question.listeningPassage && !e.question.readingPassage)
    .map((entry) => ({
      entryId: entry.id,
      question: {
        code: entry.question.code,
        type: entry.question.type,
        prompt: entry.question.prompt as { text: string; instructions?: string },
        options: entry.question.options as { id: string; text: string }[] | null,
      },
    }));

  return (
    <div className="page-container-narrow space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {tr("Buku Kesalahan", "Mistake Book")}
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {tr(
            "Soal yang pernah Anda jawab salah dijadwalkan ulang otomatis lewat spaced repetition (SM-2) supaya muncul lagi tepat sebelum Anda lupa.",
            "Questions you got wrong are rescheduled automatically with spaced repetition (SM-2) so they come back just before you forget them.",
          )}
        </p>
      </div>

      {totalActive === 0 ? (
        <Card>
          <CardContent className="text-muted-foreground py-6 text-center text-sm">
            {tr("Belum ada kesalahan tersimpan. Kerjakan", "No mistakes saved yet. Do some")}{" "}
            <Link href="/latihan-harian" className="underline">
              {tr("Latihan Harian", "Daily Practice")}
            </Link>{" "}
            {tr("untuk mulai mengisi Buku Kesalahan Anda.", "to start filling your Mistake Book.")}
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {tr(
                  `${dueEntries.length} soal siap direview hari ini`,
                  `${dueEntries.length} question(s) ready to review today`,
                )}
              </CardTitle>
              <CardDescription>
                {tr(
                  `${totalActive} total soal tersimpan di Buku Kesalahan Anda.`,
                  `${totalActive} questions saved in your Mistake Book in total.`,
                )}
              </CardDescription>
            </CardHeader>
            {recurringSkills.length > 0 ? (
              <CardContent className="flex flex-wrap gap-1.5">
                {recurringSkills.map(([skill, count]) => (
                  <Badge key={skill} variant="outline">
                    {SKILL_AREA_LABEL[skill]}: {count}
                  </Badge>
                ))}
              </CardContent>
            ) : null}
          </Card>

          {labLinks.size > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  {tr("Review bersama teks/audionya", "Review with the passage or audio")}
                </CardTitle>
                <CardDescription>
                  {tr(
                    "Soal Listening dan Reading perlu audio atau teks bacaannya. Buka lagi passage berikut di lab untuk mereview soal yang salah.",
                    "Listening and Reading questions need their audio or passage. Reopen these passages in the lab to review the questions you missed.",
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {Array.from(labLinks.values()).map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        className="hover:border-brand-navy flex items-center justify-between gap-3 rounded-md border p-3 text-sm transition-colors"
                      >
                        <span className="min-w-0">
                          <span className="text-muted-foreground block text-xs">{l.lab}</span>
                          <span className="font-medium">{l.title}</span>
                        </span>
                        <Badge variant="outline">
                          {l.count} {tr("soal", "q.")}
                        </Badge>
                      </Link>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}

          {reviewItems.length === 0 ? (
            labLinks.size > 0 ? null : (
              <Card>
                <CardContent className="text-muted-foreground py-6 text-center text-sm">
                  {tr(
                    "Tidak ada review yang jatuh tempo hari ini. Kembali lagi nanti.",
                    "No reviews are due today. Come back later.",
                  )}
                </CardContent>
              </Card>
            )
          ) : (
            <MistakeReviewSession items={reviewItems} />
          )}
        </>
      )}
    </div>
  );
}
