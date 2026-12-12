"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/layout/logo";
import { LanguageToggle } from "@/components/language-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { useLocale, useTr } from "@/lib/i18n/locale-provider";
import { cn } from "@/lib/utils";

/**
 * Header + footer for the public pages (landing, Info IELTS, Privacy) — one
 * look instead of three hand-rolled variants. `signedIn` is optional: the
 * landing page is statically cached and doesn't know the session, so it
 * always shows Log in / Sign up.
 */
export function PublicHeader({ signedIn = false }: { signedIn?: boolean }) {
  const pathname = usePathname();
  const { t } = useLocale();
  const tr = useTr();
  const links = [
    { href: "/info-ielts", label: t.nav.infoIelts },
    { href: "/privasi", label: tr("Privasi", "Privacy") },
  ];

  return (
    <header className="border-border bg-background/85 sticky top-0 z-30 border-b backdrop-blur-md">
      <div className="page-container flex h-16 items-center gap-6 px-4 sm:px-6 lg:px-8">
        <Logo />
        <nav aria-label={tr("Navigasi situs", "Site navigation")} className="hidden md:block">
          <ul className="flex items-center gap-1">
            {links.map((link) => {
              const active = pathname === link.href;
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      active
                        ? "text-foreground bg-muted"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <LanguageToggle label={t.common.language} />
          <ThemeToggle label={t.common.theme} />
          {signedIn ? (
            <Button render={<Link href="/dashboard" />} size="sm">
              {tr("Ke Dashboard", "Go to Dashboard")}
            </Button>
          ) : (
            <>
              <Button
                render={<Link href="/login" />}
                variant="ghost"
                size="sm"
                className="hidden sm:inline-flex"
              >
                {tr("Masuk", "Log in")}
              </Button>
              <Button render={<Link href="/register" />} size="sm">
                {tr("Daftar", "Sign up")}
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function PublicFooter() {
  const { t } = useLocale();
  const tr = useTr();
  return (
    <footer className="border-border text-muted-foreground border-t">
      <div className="page-container flex flex-col items-center justify-between gap-2 px-4 py-6 text-xs sm:flex-row sm:px-6 lg:px-8">
        <p>© {new Date().getFullYear()} Success IELTS</p>
        <nav aria-label={tr("Tautan kaki halaman", "Footer links")}>
          <ul className="flex items-center gap-4">
            <li>
              <Link
                href="/info-ielts"
                className="hover:text-foreground underline-offset-2 hover:underline"
              >
                {t.nav.infoIelts}
              </Link>
            </li>
            <li>
              <Link
                href="/privasi"
                className="hover:text-foreground underline-offset-2 hover:underline"
              >
                {tr("Kebijakan Privasi", "Privacy Policy")}
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
