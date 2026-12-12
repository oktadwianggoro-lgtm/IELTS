import Link from "next/link";
import { requireRole } from "@/lib/auth/rbac";
import { Logo } from "@/components/layout/logo";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { Button } from "@/components/ui/button";
import { LanguageToggle } from "@/components/language-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { getTr } from "@/lib/i18n/get-tr";
import type { Tr } from "@/lib/i18n/tr";

const navItemsFor = (tr: Tr) => [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/content", label: tr("Konten", "Content") },
  { href: "/admin/review-queue", label: tr("Antrean Review", "Review Queue") },
  { href: "/admin/test-builder", label: "Test Builder" },
  { href: "/admin/question-reports", label: tr("Laporan Soal", "Question Reports") },
];

const adminOnlyNavItemsFor = (tr: Tr) => [
  { href: "/admin/users", label: tr("Pengguna", "Users") },
  { href: "/admin/audit-log", label: "Audit Log" },
  { href: "/admin/analytics", label: tr("Analitik", "Analytics") },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Broad gate for the whole /admin area (ADMIN + TEACHER can both reach the
  // CMS). Individual pages impose stricter checks where needed — e.g. the
  // admin dashboard's user-role counts, user management, and the audit log
  // stay ADMIN-only (Master Prompt §11: "guru tidak boleh otomatis
  // mendapat akses admin penuh").
  const user = await requireRole(["ADMIN", "TEACHER"]);
  const { tr } = await getTr();
  const navItems =
    user.role === "ADMIN" ? [...navItemsFor(tr), ...adminOnlyNavItemsFor(tr)] : navItemsFor(tr);

  return (
    <div className="bg-background min-h-screen">
      <header className="border-border flex h-16 items-center justify-between border-b px-4 sm:px-6">
        <div className="flex items-center gap-4">
          <Logo href="/admin" />
          <span className="bg-brand-navy text-brand-navy-foreground rounded px-2 py-0.5 text-xs font-medium">
            Admin
          </span>
        </div>
        <div className="flex items-center gap-2">
          <LanguageToggle label={tr("Bahasa", "Language")} />
          <ThemeToggle label={tr("Tema", "Theme")} />
          <Button
            render={<Link href="/dashboard">{tr("Area siswa", "Student area")}</Link>}
            variant="ghost"
            size="sm"
          />
          <SignOutButton />
        </div>
      </header>
      <nav
        aria-label={tr("Navigasi admin", "Admin navigation")}
        className="border-border bg-muted/30 flex flex-wrap gap-1 border-b px-4 py-2 sm:px-6"
      >
        {navItems.map((item) => (
          <Button
            key={item.href}
            render={<Link href={item.href}>{item.label}</Link>}
            variant="ghost"
            size="sm"
          />
        ))}
      </nav>
      <main className="p-4 sm:p-6">{children}</main>
    </div>
  );
}
