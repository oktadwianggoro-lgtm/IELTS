import { Skeleton } from "@/components/ui/skeleton";

export default function AdminSegmentLoading() {
  return (
    <div className="page-container space-y-6 p-4 sm:p-6 lg:p-8">
      <Skeleton className="h-10 w-64 rounded-lg" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-28 w-full rounded-lg" />
        <Skeleton className="h-28 w-full rounded-lg" />
        <Skeleton className="h-28 w-full rounded-lg" />
      </div>
      <Skeleton className="h-64 w-full rounded-lg" />
    </div>
  );
}
