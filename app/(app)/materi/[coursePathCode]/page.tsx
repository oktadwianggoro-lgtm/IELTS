import Link from "next/link";
import { notFound } from "next/navigation";
import { Construction } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/db";
import { SKILL_AREA_LABEL } from "@/lib/content/labels";
import { getTr } from "@/lib/i18n/get-tr";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader, PageShell } from "@/components/layout/page-header";

export default async function CoursePathPage({
  params,
}: {
  params: Promise<{ coursePathCode: string }>;
}) {
  const { coursePathCode } = await params;
  const { tr } = await getTr();

  const coursePath = await prisma.coursePath.findUnique({
    where: { code: coursePathCode },
    include: {
      modules: {
        orderBy: { order: "asc" },
        include: { _count: { select: { lessons: { where: { reviewStatus: "PUBLISHED" } } } } },
      },
    },
  });

  if (!coursePath) notFound();

  return (
    <PageShell>
      <PageHeader
        breadcrumbs={[
          { label: tr("Materi", "Materials"), href: "/materi" },
          { label: coursePath.title },
        ]}
        title={coursePath.title}
        description={coursePath.description}
      />

      {coursePath.modules.length === 0 ? (
        <EmptyState
          icon={Construction}
          title={tr(
            "Modul untuk jalur ini sedang disiapkan.",
            "Modules for this path are being prepared.",
          )}
        />
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {coursePath.modules.map((module) => (
          <Link key={module.id} href={`/materi/${coursePath.code}/${module.code}`}>
            <Card className="hover:border-brand-navy h-full transition-colors">
              <CardHeader>
                <CardTitle className="text-base">{module.title}</CardTitle>
                <CardDescription>{module.description}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                <Badge variant="secondary">{SKILL_AREA_LABEL[module.skill]}</Badge>
                {module._count.lessons > 0 ? (
                  <Badge variant="outline">
                    {module._count.lessons} {tr("lesson tersedia", "lessons available")}
                  </Badge>
                ) : (
                  <Badge variant="outline">{tr("Segera tersedia", "Coming soon")}</Badge>
                )}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </PageShell>
  );
}
