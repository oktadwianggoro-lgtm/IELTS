"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { logAuditEvent } from "@/lib/audit/log";
import type { QuestionReportStatus } from "@prisma/client";
import { getTr } from "@/lib/i18n/get-tr";

export async function resolveQuestionReportAction(
  reportId: string,
  status: Extract<QuestionReportStatus, "RESOLVED" | "DISMISSED">,
  resolutionNotes: string,
): Promise<{ error?: string } | null> {
  const user = await requireRole(["ADMIN", "TEACHER"]);
  const { tr } = await getTr();

  const report = await prisma.questionReport.findUnique({ where: { id: reportId } });
  if (!report) return { error: tr("Laporan tidak ditemukan.", "Report not found.") };
  if (report.status !== "OPEN") return {
      error: tr("Laporan ini sudah ditindaklanjuti.", "This report has already been handled."),
    };

  await prisma.questionReport.update({
    where: { id: reportId },
    data: {
      status,
      resolvedById: user.id,
      resolvedAt: new Date(),
      resolutionNotes: resolutionNotes.trim() || null,
    },
  });

  await logAuditEvent(user.id, "question_report_resolved", "QuestionReport", reportId, {
    questionId: report.questionId,
    status,
  });

  revalidatePath("/admin/question-reports");
  return null;
}
