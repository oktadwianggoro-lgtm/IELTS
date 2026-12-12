import { Badge } from "@/components/ui/badge";
import { ScrollText } from "lucide-react";
import { PageHeader, PageShell } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireRole } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { getTr } from "@/lib/i18n/get-tr";
import { intlLocale, type Tr } from "@/lib/i18n/tr";

const actionLabels = (tr: Tr): Record<string, string> => ({
  content_status_transition: tr("Transisi status konten", "Content status change"),
  user_role_change: tr("Perubahan peran pengguna", "User role change"),
  question_report_resolved: tr("Laporan soal diselesaikan", "Question report resolved"),
  mock_test_created: tr("Mock test dibuat", "Mock test created"),
  mock_test_section_updated: tr("Section mock test diubah", "Mock test section updated"),
});

export default async function AdminAuditLogPage() {
  await requireRole(["ADMIN"]);
  const { tr, locale } = await getTr();
  const ACTION_LABEL = actionLabels(tr);

  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { actor: { select: { name: true, email: true } } },
  });

  return (
    <PageShell>
      <PageHeader
        title="Audit Log"
        description={tr(
          "Riwayat tindakan sensitif admin dan guru (200 terbaru): perubahan status konten, peran pengguna, laporan soal, dan mock test.",
          "History of sensitive admin and teacher actions (latest 200): content status, user roles, question reports and mock tests.",
        )}
      />

      {logs.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title={tr("Belum ada catatan", "No entries yet")}
          description={tr(
            "Belum ada tindakan sensitif tercatat.",
            "No sensitive actions recorded yet.",
          )}
        />
      ) : (
        <Card className="gap-0 py-0">
          <ul className="divide-border divide-y">
            {logs.map((log) => (
              <li key={log.id} className="space-y-1.5 px-4 py-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="outline">{ACTION_LABEL[log.action] ?? log.action}</Badge>
                  <time
                    dateTime={log.createdAt.toISOString()}
                    className="text-muted-foreground text-xs tabular-nums"
                  >
                    {log.createdAt.toLocaleString(intlLocale(locale))}
                  </time>
                </div>
                <p className="text-muted-foreground text-xs">
                  {log.actor.name ?? log.actor.email} · {log.entityType} {log.entityId}
                </p>
                {log.metadata ? (
                  <pre className="bg-muted overflow-x-auto rounded-lg p-2 text-xs">
                    {JSON.stringify(log.metadata, null, 2)}
                  </pre>
                ) : null}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </PageShell>
  );
}
