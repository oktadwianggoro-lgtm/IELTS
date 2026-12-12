import { PageShell } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors the standard admin page: header block, KPI row, main card. */
export default function AdminSegmentLoading() {
  return (
    <PageShell>
      <div className="space-y-2">
        <Skeleton className="h-8 w-56 rounded-lg" />
        <Skeleton className="h-4 w-full max-w-xl rounded-md" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-20 w-full rounded-xl" />
      </div>
      <Skeleton className="h-72 w-full rounded-xl" />
    </PageShell>
  );
}
