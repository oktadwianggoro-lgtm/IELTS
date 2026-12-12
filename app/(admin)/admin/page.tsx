import Link from "next/link";
import {
  BarChart3,
  BookOpenCheck,
  ClipboardList,
  Flag,
  Library,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { getTr } from "@/lib/i18n/get-tr";

function LinkCard({
  icon: Icon,
  title,
  description,
  href,
  cta,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  href: string;
  cta: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Icon className="h-4 w-4" aria-hidden />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <Button render={<Link href={href}>{cta}</Link>} variant="outline" size="sm" />
      </CardContent>
    </Card>
  );
}

export default async function AdminDashboardPage() {
  // Same gate as the /admin layout (ADMIN + TEACHER), so a teacher landing
  // on /admin isn't bounced. User-role counts and the user-management,
  // audit-log and analytics links stay ADMIN-only (Master Prompt §11).
  const user = await requireRole(["ADMIN", "TEACHER"]);
  const isAdmin = user.role === "ADMIN";
  const { tr } = await getTr();

  const [roleCounts, openReportCount, inReviewCount] = await Promise.all([
    isAdmin
      ? Promise.all([
          prisma.user.count(),
          prisma.user.count({ where: { role: "STUDENT" } }),
          prisma.user.count({ where: { role: "TEACHER" } }),
          prisma.user.count({ where: { role: "ADMIN" } }),
        ])
      : null,
    prisma.questionReport.count({ where: { status: "OPEN" } }),
    Promise.all([
      prisma.lesson.count({ where: { reviewStatus: "IN_REVIEW" } }),
      prisma.listeningPassage.count({ where: { reviewStatus: "IN_REVIEW" } }),
      prisma.readingPassage.count({ where: { reviewStatus: "IN_REVIEW" } }),
      prisma.writingTask.count({ where: { reviewStatus: "IN_REVIEW" } }),
      prisma.speakingPrompt.count({ where: { reviewStatus: "IN_REVIEW" } }),
      prisma.mockTest.count({ where: { reviewStatus: "IN_REVIEW" } }),
    ]).then((counts) => counts.reduce((a, b) => a + b, 0)),
  ]);

  return (
    <div className="page-container space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{isAdmin ? tr("Panel Admin", "Admin Panel") : tr("Panel Guru", "Teacher Panel")}</CardTitle>
          <CardDescription>
            {isAdmin
              ? tr(
                  "Manajemen kelas/penugasan belum dibangun (lihat D-040) — di luar itu, CMS konten, test builder, manajemen pengguna, laporan soal, dan audit log sudah tersedia.",
                  "Class/assignment management isn't built yet (see D-040) — apart from that, the content CMS, test builder, user management, question reports, and audit log are available.",
                )
              : tr(
                  "Kelola dan review konten, susun tryout di Test Builder, dan tindak lanjuti laporan soal dari siswa.",
                  "Manage and review content, build mock tests in the Test Builder, and follow up on question reports from students.",
                )}
          </CardDescription>
        </CardHeader>
        {roleCounts ? (
          <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              [roleCounts[0], tr("Total pengguna", "Total users")],
              [roleCounts[1], tr("Siswa", "Students")],
              [roleCounts[2], tr("Guru", "Teachers")],
              [roleCounts[3], "Admin"],
            ].map(([n, label]) => (
              <div key={String(label)}>
                <p className="text-2xl font-semibold">{n}</p>
                <p className="text-muted-foreground text-xs">{label}</p>
              </div>
            ))}
          </CardContent>
        ) : null}
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <LinkCard
          icon={BookOpenCheck}
          title={tr("Antrean Review", "Review Queue")}
          description={tr(
            `${inReviewCount} konten menunggu review.`,
            `${inReviewCount} item(s) awaiting review.`,
          )}
          href="/admin/review-queue"
          cta={tr("Buka Antrean", "Open Queue")}
        />
        <LinkCard
          icon={Flag}
          title={tr("Laporan Soal", "Question Reports")}
          description={tr(
            `${openReportCount} laporan terbuka.`,
            `${openReportCount} open report(s).`,
          )}
          href="/admin/question-reports"
          cta={tr("Buka Laporan", "Open Reports")}
        />
        <LinkCard
          icon={Library}
          title={tr("Konten", "Content")}
          description={tr(
            "Semua lesson, passage, task, prompt, dan mock test beserta status review-nya.",
            "Every lesson, passage, task, prompt, and mock test with its review status.",
          )}
          href="/admin/content"
          cta={tr("Buka Konten", "Open Content")}
        />
        <LinkCard
          icon={ClipboardList}
          title="Test Builder"
          description={tr(
            "Susun blueprint dan section tryout.",
            "Build mock test blueprints and sections.",
          )}
          href="/admin/test-builder"
          cta={tr("Buka Test Builder", "Open Test Builder")}
        />
        {isAdmin ? (
          <>
            <LinkCard
              icon={Users}
              title={tr("Pengguna", "Users")}
              description={tr(
                "Kelola peran STUDENT/TEACHER/ADMIN.",
                "Manage STUDENT/TEACHER/ADMIN roles.",
              )}
              href="/admin/users"
              cta={tr("Buka Pengguna", "Open Users")}
            />
            <LinkCard
              icon={BarChart3}
              title={tr("Analitik", "Analytics")}
              description={tr(
                "Kunjungan halaman, pengunjung unik, dan halaman terpopuler (anonim).",
                "Page visits, unique visitors, and top pages (anonymous).",
              )}
              href="/admin/analytics"
              cta={tr("Buka Analitik", "Open Analytics")}
            />
            <LinkCard
              icon={ShieldCheck}
              title="Audit Log"
              description={tr(
                "Riwayat tindakan sensitif admin.",
                "History of sensitive admin actions.",
              )}
              href="/admin/audit-log"
              cta={tr("Buka Audit Log", "Open Audit Log")}
            />
          </>
        ) : null}
      </div>
    </div>
  );
}
