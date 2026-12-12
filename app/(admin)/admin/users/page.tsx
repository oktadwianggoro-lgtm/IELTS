import { PageHeader, PageShell } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { requireRole } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { getTr } from "@/lib/i18n/get-tr";
import { UserRoleRow } from "@/components/admin/user-role-row";

export default async function AdminUsersPage() {
  const actor = await requireRole(["ADMIN"]);
  const { tr } = await getTr();

  const users = await prisma.user.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, email: true, role: true, emailVerified: true },
  });

  return (
    <PageShell>
      <PageHeader
        title={tr("Pengguna", "Users")}
        description={tr(
          "Kelola peran Siswa, Guru, dan Admin. Setiap perubahan peran dicatat di Audit Log.",
          "Manage Student, Teacher and Admin roles. Every role change is recorded in the Audit Log.",
        )}
      >
        <Badge variant="secondary">
          {users.length} {tr("pengguna", "users")}
        </Badge>
      </PageHeader>

      <Card className="gap-0 py-0">
        <ul className="divide-border divide-y">
          {users.map((u) => (
            <li key={u.id}>
              <UserRoleRow user={u} isSelf={u.id === actor.id} />
            </li>
          ))}
        </ul>
      </Card>
    </PageShell>
  );
}
