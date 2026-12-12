import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    <div className="page-container space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Audit Log</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {logs.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {tr("Belum ada tindakan sensitif tercatat.", "No sensitive actions recorded yet.")}
            </p>
          ) : (
            logs.map((log) => (
              <div
                key={log.id}
                className="border-border space-y-1 border-b pb-2 text-sm last:border-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="outline">{ACTION_LABEL[log.action] ?? log.action}</Badge>
                  <span className="text-muted-foreground text-xs">
                    {log.createdAt.toLocaleString(intlLocale(locale))}
                  </span>
                </div>
                <p className="text-muted-foreground text-xs">
                  {log.actor.name ?? log.actor.email} · {log.entityType} {log.entityId}
                </p>
                {log.metadata ? (
                  <pre className="bg-muted overflow-x-auto rounded p-2 text-xs">
                    {JSON.stringify(log.metadata, null, 2)}
                  </pre>
                ) : null}
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
