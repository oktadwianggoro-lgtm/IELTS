"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { ChevronRight, Menu } from "lucide-react";
import type { Role } from "@prisma/client";
import { Logo } from "@/components/layout/logo";
import { LanguageToggle } from "@/components/language-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { CommandMenu } from "@/components/layout/command-menu";
import { NavList, useNavLabel, type NavBadges } from "@/components/layout/nav-list";
import { AreaBadge, AreaSwitchLink } from "@/components/layout/sidebar-nav";
import { UserMenu, type HeaderUser } from "@/components/layout/user-menu";
import { useLocale, useTr } from "@/lib/i18n/locale-provider";
import { findNavContext, navGroupsFor, type NavArea } from "@/lib/nav-config";

/**
 * The one header for every signed-in page (student + admin):
 * left  — mobile: menu button (admin) or logo; desktop: current section
 * right — page search (Ctrl+K), language, theme, account menu.
 */
export function SiteHeader({
  user,
  role = "STUDENT",
  area = "student",
  badges,
}: {
  user: HeaderUser;
  role?: Role;
  area?: NavArea;
  badges?: NavBadges;
}) {
  const pathname = usePathname();
  const { t } = useLocale();
  const tr = useTr();
  const labelOf = useNavLabel();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const context = findNavContext(pathname, navGroupsFor(area, role));
  const staff = role === "ADMIN" || role === "TEACHER";

  return (
    <header className="border-border bg-background/85 sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b px-4 backdrop-blur-md sm:px-6">
      {/* Mobile: admin has no bottom bar, so its menu opens as a drawer. */}
      {area === "admin" ? (
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label={tr("Buka menu", "Open menu")}
          onClick={() => setDrawerOpen(true)}
        >
          <Menu className="h-5 w-5" aria-hidden />
        </Button>
      ) : null}
      <div className="flex min-w-0 items-center gap-2 lg:hidden">
        <Logo
          href={area === "admin" ? "/admin" : "/dashboard"}
          className="[&>span:last-child]:hidden sm:[&>span:last-child]:inline"
        />
        <AreaBadge area={area} />
      </div>

      {/* Desktop: where am I? (group › page) */}
      <div className="hidden min-w-0 items-center gap-1.5 text-sm lg:flex">
        {context ? (
          <>
            <span className="text-muted-foreground">{tr(...context.group.label)}</span>
            <ChevronRight className="text-muted-foreground h-3.5 w-3.5" aria-hidden />
            <span className="truncate font-medium">{labelOf(context.item)}</span>
          </>
        ) : null}
      </div>

      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        <CommandMenu role={role} />
        <LanguageToggle label={t.common.language} />
        <ThemeToggle label={t.common.theme} />
        <UserMenu user={user} role={role} area={area} />
      </div>

      {area === "admin" ? (
        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetContent side="left" className="w-72 overflow-y-auto">
            <SheetHeader className="border-border border-b">
              <SheetTitle className="flex items-center gap-2">
                <Logo href="/admin" />
                <AreaBadge area="admin" />
              </SheetTitle>
            </SheetHeader>
            <div className="space-y-4 px-4 pb-6">
              <NavList
                area="admin"
                role={role}
                badges={badges}
                onNavigate={() => setDrawerOpen(false)}
                ariaLabel={tr("Navigasi admin", "Admin navigation")}
              />
              {staff ? (
                <AreaSwitchLink area="admin" onNavigate={() => setDrawerOpen(false)} />
              ) : null}
            </div>
          </SheetContent>
        </Sheet>
      ) : null}
    </header>
  );
}
