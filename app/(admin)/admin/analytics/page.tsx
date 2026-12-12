import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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

  return (
    <div className="page-container space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          {tr("Analitik Penggunaan", "Usage Analytics")}
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {tr(
            "Data pertama-pihak, anonim secara default — lihat Kebijakan Privasi. Pengguna yang menonaktifkan sakelar “Analitik penggunaan” di Profil tidak tercatat di sini sama sekali.",
            "First-party data, anonymous by default — see the Privacy Policy. Users who turn off the “Usage analytics” switch in their Profile are not recorded here at all.",
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>{tr("Total kunjungan halaman", "Total page views")}</CardDescription>
            <CardTitle className="text-2xl">{summary.totalEvents}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>
              {tr("Pengunjung unik (anonim)", "Unique visitors (anonymous)")}
            </CardDescription>
            <CardTitle className="text-2xl">{summary.uniqueVisitors}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>{tr("Pengguna login unik", "Unique signed-in users")}</CardDescription>
            <CardTitle className="text-2xl">{summary.uniqueSignedInUsers}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {tr("Kunjungan Halaman — 14 Hari Terakhir", "Page Views — Last 14 Days")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {summary.totalEvents === 0 ? (
            <p className="text-muted-foreground text-sm">
              {tr("Belum ada data analitik tercatat.", "No analytics data recorded yet.")}
            </p>
          ) : (
            <LazyAnalyticsChart data={daily} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {tr("Halaman Paling Banyak Dikunjungi", "Most Visited Pages")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {topPaths.length === 0 ? (
            <p className="text-muted-foreground text-sm">{tr("Belum ada data.", "No data yet.")}</p>
          ) : (
            topPaths.map((p) => (
              <div key={p.path} className="flex items-center justify-between text-sm">
                <span className="font-mono text-xs">{p.path}</span>
                <span className="text-muted-foreground">{p.count}</span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
