import Link from "next/link";
import {
  ArrowRight,
  ClipboardCheck,
  ClipboardList,
  Flag,
  GraduationCap,
  LibraryBig,
  LineChart,
  ScrollText,
  ShieldCheck,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import { PageHeader, PageShell, SectionHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { requireRole } from "@/lib/auth/rbac";
import { getAdminQueueCounts } from "@/lib/admin/queue-counts";
import { prisma } from "@/lib/db";
import { getTr } from "@/lib/i18n/get-tr";

/** Whole-card link: icon tile, title, one-line description. */
function QuickLink({
  icon: Icon,
  title,
  description,
  href,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="group bg-card ring-foreground/10 hover:ring-primary/40 focus-visible:ring-ring flex items-start gap-3 rounded-xl p-4 ring-1 transition-shadow outline-none hover:shadow-sm focus-visible:ring-2"
    >
      <span className="bg-accent text-accent-foreground flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
        <Icon className="h-4.5 w-4.5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{title}</span>
        <span className="text-muted-foreground block text-sm">{description}</span>
      </span>
      <ArrowRight
        className="text-muted-foreground mt-0.5 h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5"
        aria-hidden
      />
    </Link>
  );
}

export default async function AdminDashboardPage() {
  // Same gate as the /admin layout (ADMIN + TEACHER), so a teacher landing
  // on /admin isn't bounced. User-role counts and the user-management,
  // audit-log and analytics links stay ADMIN-only (Master Prompt §11).
  const user = await requireRole(["ADMIN", "TEACHER"]);
  const isAdmin = user.role === "ADMIN";
  const { tr } = await getTr();

  const [roleCounts, queue] = await Promise.all([
    isAdmin
      ? Promise.all([
          prisma.user.count(),
          prisma.user.count({ where: { role: "STUDENT" } }),
          prisma.user.count({ where: { role: "TEACHER" } }),
          prisma.user.count({ where: { role: "ADMIN" } }),
        ])
      : null,
    getAdminQueueCounts(),
  ]);

  return (
    <PageShell>
      <PageHeader
        title={isAdmin ? tr("Panel Admin", "Admin Panel") : tr("Panel Guru", "Teacher Panel")}
        description={
          isAdmin
            ? tr(
                "Kelola konten, tryout, pengguna, dan pantau aktivitas. Manajemen kelas/penugasan belum dibangun (lihat D-040).",
                "Manage content, mock tests and users, and monitor activity. Class/assignment management isn't built yet (see D-040).",
              )
            : tr(
                "Kelola dan review konten, susun tryout di Test Builder, dan tindak lanjuti laporan soal dari siswa.",
                "Manage and review content, build mock tests in the Test Builder, and follow up on question reports from students.",
              )
        }
      />

      <section className="space-y-3">
        <SectionHeader title={tr("Perlu tindakan", "Needs attention")} />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Link
            href="/admin/review-queue"
            className="focus-visible:ring-ring rounded-xl outline-none focus-visible:ring-2"
          >
            <StatCard
              icon={ClipboardCheck}
              tone={queue.reviewQueue > 0 ? "amber" : "muted"}
              label={tr("Menunggu review", "Awaiting review")}
              value={queue.reviewQueue}
              hint={tr("konten di Antrean Review", "items in the Review Queue")}
              className="hover:ring-primary/40 h-full transition-shadow hover:shadow-sm"
            />
          </Link>
          <Link
            href="/admin/question-reports"
            className="focus-visible:ring-ring rounded-xl outline-none focus-visible:ring-2"
          >
            <StatCard
              icon={Flag}
              tone={queue.questionReports > 0 ? "amber" : "muted"}
              label={tr("Laporan soal terbuka", "Open question reports")}
              value={queue.questionReports}
              hint={tr("dari siswa", "from students")}
              className="hover:ring-primary/40 h-full transition-shadow hover:shadow-sm"
            />
          </Link>
          {roleCounts ? (
            <>
              <StatCard
                icon={Users}
                label={tr("Total pengguna", "Total users")}
                value={roleCounts[0]}
              />
              <StatCard
                icon={GraduationCap}
                tone="teal"
                label={tr("Siswa", "Students")}
                value={roleCounts[1]}
                hint={tr(
                  `${roleCounts[2]} guru · ${roleCounts[3]} admin`,
                  `${roleCounts[2]} teachers · ${roleCounts[3]} admins`,
                )}
              />
            </>
          ) : null}
        </div>
      </section>

      <section className="space-y-3">
        <SectionHeader title={tr("Pintasan", "Shortcuts")} />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <QuickLink
            icon={LibraryBig}
            title={tr("Konten", "Content")}
            description={tr(
              "Lesson, passage, task, prompt, dan mock test beserta status review-nya.",
              "Lessons, passages, tasks, prompts and mock tests with their review status.",
            )}
            href="/admin/content"
          />
          <QuickLink
            icon={ClipboardCheck}
            title={tr("Antrean Review", "Review Queue")}
            description={tr(
              "Semua konten berstatus Dalam Review.",
              "Everything currently In Review.",
            )}
            href="/admin/review-queue"
          />
          <QuickLink
            icon={ClipboardList}
            title="Test Builder"
            description={tr(
              "Susun blueprint dan section tryout.",
              "Build mock test blueprints and sections.",
            )}
            href="/admin/test-builder"
          />
          <QuickLink
            icon={Flag}
            title={tr("Laporan Soal", "Question Reports")}
            description={tr(
              "Tindak lanjuti soal yang dilaporkan siswa.",
              "Follow up on questions students reported.",
            )}
            href="/admin/question-reports"
          />
          {isAdmin ? (
            <>
              <QuickLink
                icon={UserRound}
                title={tr("Pengguna", "Users")}
                description={tr(
                  "Kelola peran STUDENT/TEACHER/ADMIN.",
                  "Manage STUDENT/TEACHER/ADMIN roles.",
                )}
                href="/admin/users"
              />
              <QuickLink
                icon={LineChart}
                title={tr("Analitik", "Analytics")}
                description={tr(
                  "Kunjungan halaman, pengunjung unik, halaman terpopuler (anonim).",
                  "Page visits, unique visitors and top pages (anonymous).",
                )}
                href="/admin/analytics"
              />
              <QuickLink
                icon={ScrollText}
                title="Audit Log"
                description={tr(
                  "Riwayat tindakan sensitif admin.",
                  "History of sensitive admin actions.",
                )}
                href="/admin/audit-log"
              />
            </>
          ) : (
            <QuickLink
              icon={ShieldCheck}
              title={tr("Area Siswa", "Student Area")}
              description={tr(
                "Lihat aplikasi seperti yang dilihat siswa.",
                "See the app the way students do.",
              )}
              href="/dashboard"
            />
          )}
        </div>
      </section>
    </PageShell>
  );
}
