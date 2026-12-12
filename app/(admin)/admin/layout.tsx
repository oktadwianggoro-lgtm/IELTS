import { AppShell } from "@/components/layout/app-shell";
import { requireRole } from "@/lib/auth/rbac";
import { getAdminQueueCounts } from "@/lib/admin/queue-counts";
import { prisma } from "@/lib/db";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Broad gate for the whole /admin area (ADMIN + TEACHER can both reach the
  // CMS). Individual pages impose stricter checks where needed — e.g. the
  // admin dashboard's user-role counts, user management, and the audit log
  // stay ADMIN-only (Master Prompt §11: "guru tidak boleh otomatis
  // mendapat akses admin penuh"). The menu hides those items for TEACHER
  // (see `adminOnly` in lib/nav-config.ts).
  const sessionUser = await requireRole(["ADMIN", "TEACHER"]);
  const [user, badges] = await Promise.all([
    prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: { name: true, email: true, image: true },
    }),
    getAdminQueueCounts(),
  ]);
  if (!user) return null;

  return (
    <AppShell user={user} role={sessionUser.role} area="admin" badges={badges}>
      {children}
    </AppShell>
  );
}
