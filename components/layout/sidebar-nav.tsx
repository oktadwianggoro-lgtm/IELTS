"use client";

import Link from "next/link";
import { ArrowLeftRight } from "lucide-react";
import type { Role } from "@prisma/client";
import { Logo } from "@/components/layout/logo";
import { NavList, type NavBadges } from "@/components/layout/nav-list";
import { useTr } from "@/lib/i18n/locale-provider";
import type { NavArea } from "@/lib/nav-config";

/** Link between the student area and the admin panel (staff only). */
export function AreaSwitchLink({ area, onNavigate }: { area: NavArea; onNavigate?: () => void }) {
  const tr = useTr();
  const toAdmin = area === "student";
  return (
    <Link
      href={toAdmin ? "/admin" : "/dashboard"}
      onClick={onNavigate}
      className="border-sidebar-border text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground flex items-center gap-3 rounded-lg border border-dashed px-3 py-2 text-sm font-medium transition-colors"
    >
      <ArrowLeftRight className="h-4 w-4 shrink-0 opacity-80" aria-hidden />
      <span className="truncate">
        {toAdmin ? tr("Panel Admin", "Admin Panel") : tr("Area Siswa", "Student Area")}
      </span>
    </Link>
  );
}

export function AreaBadge({ area }: { area: NavArea }) {
  if (area !== "admin") return null;
  return (
    <span className="bg-brand-navy text-brand-navy-foreground rounded-md px-1.5 py-0.5 text-[0.6875rem] font-semibold tracking-wide uppercase">
      Admin
    </span>
  );
}

/** Desktop sidebar — identical structure for the student area and the admin panel. */
export function SidebarNav({
  area = "student",
  role = "STUDENT",
  badges,
}: {
  area?: NavArea;
  role?: Role;
  badges?: NavBadges;
}) {
  const tr = useTr();
  const showSwitch = role === "ADMIN" || role === "TEACHER";

  return (
    <aside className="border-sidebar-border bg-sidebar sticky top-0 hidden h-svh w-64 shrink-0 flex-col border-r lg:flex">
      <div className="border-sidebar-border flex h-16 shrink-0 items-center gap-2 border-b px-5">
        <Logo href={area === "admin" ? "/admin" : "/dashboard"} />
        <AreaBadge area={area} />
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-5">
        <NavList
          area={area}
          role={role}
          badges={badges}
          ariaLabel={
            area === "admin"
              ? tr("Navigasi admin", "Admin navigation")
              : tr("Navigasi utama", "Main navigation")
          }
        />
      </div>
      {showSwitch ? (
        <div className="border-sidebar-border shrink-0 border-t p-3">
          <AreaSwitchLink area={area} />
        </div>
      ) : null}
    </aside>
  );
}
