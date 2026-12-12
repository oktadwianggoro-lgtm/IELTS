import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    <div className="page-container space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{tr("Manajemen Pengguna", "User Management")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          {users.map((u) => (
            <UserRoleRow key={u.id} user={u} isSelf={u.id === actor.id} />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
