"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import type { Role } from "@prisma/client";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { NavList, useNavLabel } from "@/components/layout/nav-list";
import { AreaSwitchLink } from "@/components/layout/sidebar-nav";
import { allNavItems, isNavItemActive, mobilePrimaryHrefs } from "@/lib/nav-config";
import { useLocale, useTr } from "@/lib/i18n/locale-provider";
import { cn } from "@/lib/utils";

/**
 * Student mobile navigation: the four most-used destinations in a thumb-
 * reachable bottom bar, and "More" opening the same grouped menu as the
 * desktop sidebar (minus those four).
 */
export function BottomNav({ role = "STUDENT" }: { role?: Role }) {
  const pathname = usePathname();
  const { t } = useLocale();
  const tr = useTr();
  const labelOf = useNavLabel();
  const [open, setOpen] = useState(false);
  const showSwitch = role === "ADMIN" || role === "TEACHER";

  const primaryItems = mobilePrimaryHrefs
    .map((href) => allNavItems.find((item) => item.href === href))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const isMoreActive = !primaryItems.some((item) => isNavItemActive(item, pathname));
  const itemClass =
    "flex flex-col items-center gap-1 pt-2 pb-1.5 text-[0.6875rem] font-medium transition-colors";

  return (
    <nav
      className="border-border bg-background/90 fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      aria-label={tr("Navigasi utama", "Main navigation")}
    >
      <ul className="grid grid-cols-5">
        {primaryItems.map((item) => {
          const active = isNavItemActive(item, pathname);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(itemClass, active ? "text-primary" : "text-muted-foreground")}
              >
                <span
                  className={cn(
                    "flex h-7 w-12 items-center justify-center rounded-full transition-colors",
                    active && "bg-accent",
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="max-w-full truncate px-1">{labelOf(item)}</span>
              </Link>
            </li>
          );
        })}
        <li>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              className={cn(
                itemClass,
                "w-full",
                isMoreActive ? "text-primary" : "text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-12 items-center justify-center rounded-full transition-colors",
                  isMoreActive && "bg-accent",
                )}
              >
                <Menu className="h-5 w-5" aria-hidden />
              </span>
              <span>{t.nav.more}</span>
            </SheetTrigger>
            <SheetContent side="bottom" className="max-h-[80svh] overflow-y-auto rounded-t-2xl">
              <SheetHeader>
                <SheetTitle>{t.nav.more}</SheetTitle>
              </SheetHeader>
              <div className="space-y-4 px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
                <NavList
                  area="student"
                  role={role}
                  exclude={mobilePrimaryHrefs}
                  onNavigate={() => setOpen(false)}
                  ariaLabel={tr("Menu lainnya", "More menu")}
                />
                {showSwitch ? (
                  <AreaSwitchLink area="student" onNavigate={() => setOpen(false)} />
                ) : null}
              </div>
            </SheetContent>
          </Sheet>
        </li>
      </ul>
    </nav>
  );
}
