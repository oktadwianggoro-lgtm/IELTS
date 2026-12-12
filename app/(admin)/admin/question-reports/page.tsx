import { Flag } from "lucide-react";
import { PageHeader, PageShell } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireRole } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { getTr } from "@/lib/i18n/get-tr";
import { QuestionReportRow } from "@/components/admin/question-report-row";

export default async function AdminQuestionReportsPage() {
  await requireRole(["ADMIN", "TEACHER"]);
  const { tr } = await getTr();

  const reports = await prisma.questionReport.findMany({
    where: { status: "OPEN" },
    orderBy: { createdAt: "desc" },
    include: {
      reportedBy: { select: { name: true, email: true } },
      question: {
        select: {
          code: true,
          prompt: true,
          lesson: { select: { code: true } },
          listeningPassage: { select: { code: true } },
          readingPassage: { select: { code: true } },
        },
      },
    },
  });

  return (
    <PageShell>
      <PageHeader
        title={tr("Laporan Soal", "Question Reports")}
        description={tr(
          "Soal yang dilaporkan siswa bermasalah. Periksa soalnya, perbaiki di konten bila perlu, lalu tandai selesai atau abaikan.",
          "Questions students flagged as problematic. Check the question, fix the content if needed, then resolve or dismiss.",
        )}
      >
        <Badge variant="secondary">
          {reports.length} {tr("terbuka", "open")}
        </Badge>
      </PageHeader>

      {reports.length === 0 ? (
        <EmptyState
          icon={Flag}
          title={tr("Tidak ada laporan terbuka", "No open reports")}
          description={tr(
            "Tidak ada laporan terbuka saat ini.",
            "There are no open reports right now.",
          )}
        />
      ) : (
        <Card className="gap-0 py-0">
          {/* div, not ul: a row renders nothing once resolved. */}
          <div className="divide-border divide-y">
            {reports.map((r) => (
              <QuestionReportRow
                key={r.id}
                report={{
                  id: r.id,
                  reason: r.reason,
                  details: r.details,
                  createdAt: r.createdAt,
                  reportedBy: r.reportedBy,
                  question: { code: r.question.code, prompt: r.question.prompt },
                  parentContentCode:
                    r.question.lesson?.code ??
                    r.question.listeningPassage?.code ??
                    r.question.readingPassage?.code ??
                    null,
                }}
              />
            ))}
          </div>
        </Card>
      )}
    </PageShell>
  );
}
