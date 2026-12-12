import { BarChart3, Eye, UserCheck, Users } from "lucide-react";
import { PageHeader, PageShell } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { StatCard } from "@/components/ui/stat-card";
import { LazyAnalyticsChart } from "@/components/charts/lazy";
import { requireRole } from "@/lib/auth/rbac";
import { getAnalyticsSummary, getDailyPageViews, getTopPaths } from "@/lib/analytics/stats";
import { getTr } from "@/lib/i18n/get-tr";

export default async function AdminAnalyticsPage() {
  await requireRole(["ADMIN"]);
  const { tr } = await getTr();

  const [summary, daily, topPaths] = await Promise.all([
    getAnalyticsSummary(),
    getDailyPageViews(14),
    getTopPaths(10),
  ]);
  const maxCount = Math.max(1, ...topPaths.map((p) => p.count));

  return (
    <PageShell>
      <PageHeader
        title={tr("Analitik Penggunaan", "Usage Analytics")}
        description={tr(
          "Data pertama-pihak, anonim secara default — lihat Kebijakan Privasi. Pengguna yang menonaktifkan sakelar “Analitik penggunaan” di Profil tidak tercatat di sini sama sekali.",
          "First-party data, anonymous by default — see the Privacy Policy. Users who turn off the “Usage analytics” switch in their Profile are not recorded here at all.",
        )}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          icon={Eye}
          label={tr("Total kunjungan halaman", "Total page views")}
          value={summary.totalEvents}
        />
        <StatCard
          icon={Users}
          tone="teal"
          label={tr("Pengunjung unik (anonim)", "Unique visitors (anonymous)")}
          value={summary.uniqueVisitors}
        />
        <StatCard
          icon={UserCheck}
          tone="amber"
          label={tr("Pengguna login unik", "Unique signed-in users")}
          value={summary.uniqueSignedInUsers}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader>
            <CardTitle>
              {tr("Kunjungan Halaman — 14 Hari Terakhir", "Page Views — Last 14 Days")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {summary.totalEvents === 0 ? (
              <EmptyState
                icon={BarChart3}
                title={tr("Belum ada data analitik tercatat.", "No analytics data recorded yet.")}
              />
            ) : (
              <LazyAnalyticsChart data={daily} />
            )}
          </CardContent>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>{tr("Halaman Paling Banyak Dikunjungi", "Most Visited Pages")}</CardTitle>
          </CardHeader>
          <CardContent>
            {topPaths.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                {tr("Belum ada data.", "No data yet.")}
              </p>
            ) : (
              <ol className="space-y-2.5">
                {topPaths.map((p) => (
                  <li key={p.path} className="space-y-1 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <span className="truncate font-mono text-xs">{p.path}</span>
                      <span className="text-muted-foreground tabular-nums">{p.count}</span>
                    </div>
                    <div className="bg-muted h-1.5 overflow-hidden rounded-full" aria-hidden>
                      <div
                        className="bg-primary h-full rounded-full"
                        style={{ width: `${Math.round((p.count / maxCount) * 100)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>
    </PageShell>
  );
}
