import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { ChevronRight, ClipboardCheck } from "lucide-react";
import { PageHeader, PageShell } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireRole } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { getTr } from "@/lib/i18n/get-tr";

/**
 * "Teacher review queue" (Master Prompt §11) — a single cross-type view
 * of everything sitting in IN_REVIEW, rather than making a reviewer hunt
 * through 6 separate content-type cards on /admin/content to find what
 * actually needs their attention right now.
 */
export default async function ReviewQueuePage() {
  await requireRole(["ADMIN", "TEACHER"]);
  const { tr } = await getTr();

  const [lessons, listening, reading, writing, speaking, mockTests] = await Promise.all([
    prisma.lesson.findMany({
      where: { reviewStatus: "IN_REVIEW" },
      select: { code: true, title: true },
    }),
    prisma.listeningPassage.findMany({
      where: { reviewStatus: "IN_REVIEW" },
      select: { code: true, title: true },
    }),
    prisma.readingPassage.findMany({
      where: { reviewStatus: "IN_REVIEW" },
      select: { code: true, title: true },
    }),
    prisma.writingTask.findMany({
      where: { reviewStatus: "IN_REVIEW" },
      select: { code: true, title: true },
    }),
    prisma.speakingPrompt.findMany({
      where: { reviewStatus: "IN_REVIEW" },
      select: { code: true, title: true },
    }),
    prisma.mockTest.findMany({
      where: { reviewStatus: "IN_REVIEW" },
      select: { code: true, title: true },
    }),
  ]);

  const items = [
    ...lessons.map((x) => ({ ...x, type: "Lesson" })),
    ...listening.map((x) => ({ ...x, type: "Listening Passage" })),
    ...reading.map((x) => ({ ...x, type: "Reading Passage" })),
    ...writing.map((x) => ({ ...x, type: "Writing Task" })),
    ...speaking.map((x) => ({ ...x, type: "Speaking Prompt" })),
    ...mockTests.map((x) => ({ ...x, type: "Mock Test" })),
  ];

  return (
    <PageShell>
      <PageHeader
        title={tr("Antrean Review", "Review Queue")}
        description={tr(
          "Semua konten berstatus Dalam Review, lintas jenis konten — buka untuk menyetujui atau mengembalikannya.",
          "Everything currently In Review, across content types — open an item to approve or return it.",
        )}
      >
        <Badge variant="secondary">
          {items.length} {tr("menunggu", "waiting")}
        </Badge>
      </PageHeader>

      {items.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title={tr("Antrean kosong", "Queue is empty")}
          description={tr(
            "Tidak ada konten yang menunggu review saat ini.",
            "There is no content awaiting review right now.",
          )}
        />
      ) : (
        <Card className="gap-0 py-0">
          <ul className="divide-border divide-y">
            {items.map((item) => (
              <li key={`${item.type}-${item.code}`}>
                <Link
                  href={`/admin/content/${item.code}`}
                  className="hover:bg-muted/50 focus-visible:bg-muted/50 flex items-center gap-3 px-4 py-3 text-sm transition-colors outline-none"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{item.title}</p>
                    <p className="text-muted-foreground truncate text-xs">{item.code}</p>
                  </div>
                  <Badge variant="outline">{item.type}</Badge>
                  <ChevronRight className="text-muted-foreground h-4 w-4 shrink-0" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </PageShell>
  );
}
