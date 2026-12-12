import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader, PageShell } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { getTr } from "@/lib/i18n/get-tr";
import { SectionManager } from "@/components/admin/section-manager";

export default async function EditMockTestPage({ params }: { params: Promise<{ code: string }> }) {
  await requireRole(["ADMIN", "TEACHER"]);
  const { tr } = await getTr();
  const { code } = await params;

  const mockTest = await prisma.mockTest.findUnique({
    where: { code },
    include: {
      blueprint: true,
      sections: {
        orderBy: { order: "asc" },
        include: {
          listeningPassage: { select: { code: true, title: true } },
          readingPassage: { select: { code: true, title: true } },
        },
      },
    },
  });
  if (!mockTest) notFound();

  const availablePassages =
    mockTest.blueprint.skill === "LISTENING"
      ? await prisma.listeningPassage.findMany({
          where: { reviewStatus: "PUBLISHED" },
          select: { code: true, title: true },
        })
      : mockTest.blueprint.skill === "READING"
        ? await prisma.readingPassage.findMany({
            where: { reviewStatus: "PUBLISHED" },
            select: { code: true, title: true },
          })
        : [];

  const usedCodes = new Set(
    mockTest.sections.map((s) => s.listeningPassage?.code ?? s.readingPassage?.code),
  );
  const selectablePassages = availablePassages.filter((p) => !usedCodes.has(p.code));

  return (
    <PageShell>
      <PageHeader
        breadcrumbs={[
          { label: "Test Builder", href: "/admin/test-builder" },
          { label: mockTest.title },
        ]}
        title={mockTest.title}
        description={mockTest.blueprint.description}
        actions={
          <Button
            render={
              <Link href={`/admin/content/${mockTest.code}`}>
                {tr("Status & review", "Status & review")}
              </Link>
            }
            variant="outline"
            size="sm"
          />
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">{mockTest.code}</Badge>
          <Badge variant="outline">{mockTest.blueprint.examType}</Badge>
          <Badge variant="outline">{mockTest.blueprint.skill}</Badge>
          <Badge variant="outline">
            {Math.round(mockTest.blueprint.totalSeconds / 60)} {tr("menit", "min")}
          </Badge>
        </div>
      </PageHeader>

      <SectionManager
        mockTestCode={mockTest.code}
        sections={mockTest.sections.map((s) => ({
          id: s.id,
          order: s.order,
          title: s.listeningPassage?.title ?? s.readingPassage?.title ?? "—",
          code: s.listeningPassage?.code ?? s.readingPassage?.code ?? "—",
        }))}
        selectablePassages={selectablePassages}
      />
    </PageShell>
  );
}
