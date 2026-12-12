import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

  return (
    <div className="page-container space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Test Builder
            <Button
              render={
                <Link href="/admin/test-builder/new">
                  {tr("Buat Mock Test Baru", "Create New Mock Test")}
                </Link>
              }
              size="sm"
            />
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          {mockTests.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {tr("Belum ada mock test.", "No mock tests yet.")}
            </p>
          ) : (
            mockTests.map((t) => (
              <Link
                key={t.id}
                href={`/admin/test-builder/${t.code}`}
                className="border-border hover:border-brand-navy flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 text-sm"
              >
                <div>
                  <p className="font-medium">{t.title}</p>
                  <p className="text-muted-foreground text-xs">
                    {t.code} · {t.blueprint.examType} · {t.blueprint.skill} · {t._count.sections}{" "}
                    section
                  </p>
                </div>
                <Badge variant="outline">{contentStatusLabel(t.reviewStatus, locale)}</Badge>
              </Link>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
