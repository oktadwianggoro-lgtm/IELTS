import Link from "next/link";
import { ChevronRight, ClipboardList, Plus } from "lucide-react";
import { PageHeader, PageShell } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireRole } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { getTr } from "@/lib/i18n/get-tr";
import { contentStatusLabel } from "@/lib/content/labels";

export default async function TestBuilderPage() {
  await requireRole(["ADMIN", "TEACHER"]);
  const { tr, locale } = await getTr();

  const mockTests = await prisma.mockTest.findMany({
    orderBy: { title: "asc" },
    include: { blueprint: true, _count: { select: { sections: true } } },
  });

  const createButton = (
    <Button
      render={
        <Link href="/admin/test-builder/new">
          <Plus aria-hidden />
          {tr("Buat Mock Test Baru", "Create New Mock Test")}
        </Link>
      }
      size="sm"
    />
  );

  return (
    <PageShell>
      <PageHeader
        title="Test Builder"
        description={tr(
          "Susun mock test (tryout) dari blueprint dan passage yang sudah diterbitkan.",
          "Assemble mock tests from blueprints and published passages.",
        )}
        actions={createButton}
      />

      {mockTests.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={tr("Belum ada mock test", "No mock tests yet")}
          description={tr(
            "Buat mock test pertama, lalu tambahkan section dari passage yang sudah diterbitkan.",
            "Create the first mock test, then add sections from published passages.",
          )}
          action={createButton}
        />
      ) : (
        <Card className="gap-0 py-0">
          <ul className="divide-border divide-y">
            {mockTests.map((t) => (
              <li key={t.id}>
                <Link
                  href={`/admin/test-builder/${t.code}`}
                  className="hover:bg-muted/50 focus-visible:bg-muted/50 flex items-center gap-3 px-4 py-3 text-sm transition-colors outline-none"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{t.title}</p>
                    <p className="text-muted-foreground truncate text-xs">
                      {t.code} · {t.blueprint.examType} · {t.blueprint.skill} · {t._count.sections}{" "}
                      section
                    </p>
                  </div>
                  <Badge variant="outline">{contentStatusLabel(t.reviewStatus, locale)}</Badge>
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
