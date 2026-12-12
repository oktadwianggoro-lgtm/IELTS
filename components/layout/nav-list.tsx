"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@prisma/client";
import {
  isNavItemActive,
  navGroupsFor,
  type NavArea,
  type NavBadgeKey,
  type NavItem,
} from "@/lib/nav-config";
import { useLocale, useTr } from "@/lib/i18n/locale-provider";
import { cn } from "@/lib/utils";

export type NavBadges = Partial<Record<NavBadgeKey, number>>;

/** Resolves an item's label from the dictionary key or its own bilingual pair. */
export function useNavLabel() {
  const { t } = useLocale();
  const tr = useTr();
  return (item: NavItem) =>
    item.key ? t.nav[item.key] : item.label ? tr(...item.label) : item.href;
}

/**
 * The grouped menu used by BOTH the desktop sidebar and the mobile drawer,
 * for both areas (student / admin) — one look, one active-state rule.
 */
export function NavList({
  area,
  role,
  badges,
  onNavigate,
  exclude,
  ariaLabel,
}: {
  area: NavArea;
  role: Role;
  badges?: NavBadges;
  onNavigate?: () => void;
  /** Hrefs to leave out (e.g. the ones already in the mobile bottom bar). */
  exclude?: string[];
  ariaLabel: string;
}) {
  const pathname = usePathname();
  const tr = useTr();
  const labelOf = useNavLabel();
  const groups = navGroupsFor(area, role)
    .map((g) => ({ ...g, items: g.items.filter((i) => !exclude?.includes(i.href)) }))
    .filter((g) => g.items.length > 0);

  return (
    <nav aria-label={ariaLabel} className="space-y-6">
      {groups.map((group) => (
        <div key={group.key} className="space-y-1">
          <p className="text-muted-foreground px-3 pb-1 text-[0.6875rem] font-semibold tracking-wider uppercase">
            {tr(...group.label)}
          </p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = isNavItemActive(item, pathname);
              const Icon = item.icon;
              const count = item.badgeKey ? badges?.[item.badgeKey] : undefined;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      "focus-visible:ring-sidebar-ring outline-none focus-visible:ring-2",
                      active
                        ? "bg-sidebar-accent text-sidebar-accent-foreground before:bg-sidebar-primary before:absolute before:top-1/2 before:-left-3 before:h-5 before:w-1 before:-translate-y-1/2 before:rounded-r-full"
                        : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        active ? "text-sidebar-primary" : "opacity-80",
                      )}
                      aria-hidden
                    />
                    <span className="truncate">{labelOf(item)}</span>
                    {count ? (
                      <span className="bg-brand-amber text-brand-amber-foreground ml-auto min-w-5 rounded-full px-1.5 text-center text-[0.6875rem] leading-5 font-semibold tabular-nums">
                        {count > 99 ? "99+" : count}
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
