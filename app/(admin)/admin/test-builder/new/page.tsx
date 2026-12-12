import { PageHeader, PageShell } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { requireRole } from "@/lib/auth/rbac";
import { getTr } from "@/lib/i18n/get-tr";
import { CreateMockTestForm } from "@/components/admin/create-mock-test-form";

export default async function NewMockTestPage() {
  await requireRole(["ADMIN", "TEACHER"]);
  const { tr } = await getTr();

  return (
    <PageShell width="narrow">
      <PageHeader
        breadcrumbs={[
          { label: "Test Builder", href: "/admin/test-builder" },
          { label: tr("Buat Baru", "New") },
        ]}
        title={tr("Buat Mock Test Baru", "Create New Mock Test")}
        description={tr(
          "Isi kode, judul, dan blueprint (jenis ujian, skill, durasi); section ditambahkan di langkah berikutnya.",
          "Fill in the code, title and blueprint (exam type, skill, duration); sections are added in the next step.",
        )}
      />
      <Card>
        <CardContent>
          <CreateMockTestForm />
        </CardContent>
      </Card>
    </PageShell>
  );
}
