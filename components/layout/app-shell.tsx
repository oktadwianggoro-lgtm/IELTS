import { BottomNav } from "@/components/layout/bottom-nav";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { SiteHeader } from "@/components/layout/site-header";
import { AccountBanners } from "@/components/layout/account-banners";
import type { Role } from "@prisma/client";

type HeaderUser = { name: string | null; email: string; image: string | null; guest?: boolean };

export function AppShell({
  children,
  user,
  emailVerified,
  onboardingCompleted,
  role = "STUDENT",
}: {
  children: React.ReactNode;
  user: HeaderUser;
  emailVerified: boolean;
  onboardingCompleted: boolean;
  /** ADMIN/TEACHER get an entry point to /admin in the navigation. */
  role?: Role;
}) {
  const showAdmin = role === "ADMIN" || role === "TEACHER";
  return (
    <div className="bg-background flex min-h-screen">
      <SidebarNav showAdmin={showAdmin} />
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <SiteHeader user={user} />
        <AccountBanners emailVerified={emailVerified} onboardingCompleted={onboardingCompleted} />
        <main className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">{children}</main>
      </div>
      <BottomNav showAdmin={showAdmin} />
    </div>
  );
}
