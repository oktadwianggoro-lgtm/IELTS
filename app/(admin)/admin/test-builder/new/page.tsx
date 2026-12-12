import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth/rbac";
import { getTr } from "@/lib/i18n/get-tr";
import { CreateMockTestForm } from "@/components/admin/create-mock-test-form";

export default async function NewMockTestPage() {
  await requireRole(["ADMIN", "TEACHER"]);
  const { tr } = await getTr();

  return (
    <div className="page-container-narrow space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{tr("Buat Mock Test Baru", "Create New Mock Test")}</CardTitle>
        </CardHeader>
        <CardContent>
          <CreateMockTestForm />
        </CardContent>
      </Card>
    </div>
  );
}
