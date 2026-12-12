import { BottomNav } from "@/components/layout/bottom-nav";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { SiteHeader } from "@/components/layout/site-header";
import { AccountBanners } from "@/components/layout/account-banners";
import type { NavBadges } from "@/components/layout/nav-list";
import type { HeaderUser } from "@/components/layout/user-menu";
import type { NavArea } from "@/lib/nav-config";
import type { Role } from "@prisma/client";

/**
 * The single application frame for signed-in pages. The student area and
 * the admin panel both render through here — same sidebar, header, spacing
 * and theme — differing only in which menu (`area`) is shown.
 */
export function AppShell({
  children,
  user,
  role = "STUDENT",
  area = "student",
  badges,
  emailVerified = true,
  onboardingCompleted = true,
}: {
  children: React.ReactNode;
  user: HeaderUser;
  role?: Role;
  area?: NavArea;
  /** Live counters for admin menu items (pending reviews, open reports). */
  badges?: NavBadges;
  emailVerified?: boolean;
  onboardingCompleted?: boolean;
}) {
  return (
    <div className="bg-background flex min-h-svh">
      <SidebarNav area={area} role={role} badges={badges} />
      <div className="flex min-h-svh min-w-0 flex-1 flex-col">
        <SiteHeader user={user} role={role} area={area} badges={badges} />
        {area === "student" ? (
          <AccountBanners emailVerified={emailVerified} onboardingCompleted={onboardingCompleted} />
        ) : null}
        <main
          className={
            area === "student" ? "flex flex-1 flex-col pb-24 lg:pb-0" : "flex flex-1 flex-col"
          }
        >
          {children}
        </main>
      </div>
      {area === "student" ? <BottomNav role={role} /> : null}
    </div>
  );
}
