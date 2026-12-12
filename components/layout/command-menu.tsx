"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Search } from "lucide-react";
import type { Role } from "@prisma/client";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { dictionary } from "@/lib/i18n/dictionary";
import { useTr } from "@/lib/i18n/locale-provider";
import { navGroupsFor, type NavItem } from "@/lib/nav-config";
import { useNavLabel } from "@/components/layout/nav-list";
import { cn } from "@/lib/utils";

type Entry = {
  href: string;
  label: string;
  group: string;
  icon: NavItem["icon"];
  haystack: string;
};

/**
 * Ctrl/⌘+K quick navigation to any page the user can open. Matches labels in
 * BOTH languages, so "materials" finds "Materi" while the UI is Indonesian.
 */
export function CommandMenu({ role }: { role: Role }) {
  const router = useRouter();
  const tr = useTr();
  const labelOf = useNavLabel();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const staff = role === "ADMIN" || role === "TEACHER";

  const entries = useMemo<Entry[]>(() => {
    const groups = [
      ...navGroupsFor("student", role),
      ...(staff ? navGroupsFor("admin", role) : []),
    ];
    return groups.flatMap((g) =>
      g.items.map((item) => {
        const both = item.key
          ? [dictionary.id.nav[item.key], dictionary.en.nav[item.key]]
          : [...(item.label ?? [])];
        return {
          href: item.href,
          label: labelOf(item),
          group: tr(...g.label) + (g.key.startsWith("admin") ? " · Admin" : ""),
          icon: item.icon,
          haystack: [...both, ...g.label, item.href].join(" ").toLowerCase(),
        };
      }),
    );
  }, [role, staff, labelOf, tr]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    const terms = q.split(/\s+/);
    return entries.filter((e) => terms.every((t) => e.haystack.includes(t)));
  }, [entries, query]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setQuery("");
      setActive(0);
    }
  }

  function go(entry: Entry | undefined) {
    if (!entry) return;
    onOpenChange(false);
    router.push(entry.href);
  }

  function onInputKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next =
        e.key === "ArrowDown" ? Math.min(active + 1, results.length - 1) : Math.max(active - 1, 0);
      setActive(next);
      listRef.current?.children[next]?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(results[active]);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={tr("Cari halaman (Ctrl+K)", "Search pages (Ctrl+K)")}
        className="border-border bg-background text-muted-foreground hover:text-foreground hover:bg-muted/60 focus-visible:ring-ring/50 flex h-9 items-center gap-2 rounded-lg border px-2.5 text-sm transition-colors outline-none focus-visible:ring-3 md:w-56 lg:w-64"
      >
        <Search className="h-4 w-4 shrink-0" aria-hidden />
        <span className="hidden flex-1 text-left md:inline">
          {tr("Cari halaman…", "Search pages…")}
        </span>
        <kbd className="bg-muted hidden rounded px-1.5 font-mono text-[0.6875rem] font-medium md:inline">
          Ctrl K
        </kbd>
      </button>

      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          showCloseButton={false}
          className="top-[12%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-lg"
        >
          <DialogTitle className="sr-only">{tr("Cari halaman", "Search pages")}</DialogTitle>
          <div className="border-border flex items-center gap-2 border-b px-3">
            <Search className="text-muted-foreground h-4 w-4 shrink-0" aria-hidden />
            <input
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onInputKey}
              placeholder={tr("Ketik nama halaman…", "Type a page name…")}
              aria-label={tr("Cari halaman", "Search pages")}
              role="combobox"
              aria-expanded
              aria-controls="command-menu-list"
              aria-activedescendant={results[active] ? `cmd-${results[active].href}` : undefined}
              className="placeholder:text-muted-foreground h-12 flex-1 bg-transparent text-sm outline-none"
            />
          </div>
          {results.length === 0 ? (
            <p className="text-muted-foreground px-4 py-8 text-center text-sm">
              {tr("Tidak ada halaman yang cocok.", "No matching pages.")}
            </p>
          ) : (
            <ul
              id="command-menu-list"
              ref={listRef}
              role="listbox"
              className="max-h-[min(24rem,60svh)] overflow-y-auto p-1.5"
            >
              {results.map((entry, i) => {
                const Icon = entry.icon;
                return (
                  <li
                    key={entry.href}
                    id={`cmd-${entry.href}`}
                    role="option"
                    aria-selected={i === active}
                    onMouseMove={() => setActive(i)}
                    onClick={() => go(entry)}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm",
                      i === active && "bg-accent text-accent-foreground",
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0 opacity-70" aria-hidden />
                    <span className="flex-1 truncate">{entry.label}</span>
                    <span className="text-muted-foreground truncate text-xs">{entry.group}</span>
                    {i === active ? (
                      <CornerDownLeft className="h-3.5 w-3.5 opacity-60" aria-hidden />
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
