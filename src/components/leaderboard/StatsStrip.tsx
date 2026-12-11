import { Skeleton } from "@/components/ui/skeleton";
import { fmt, inventoryUrl } from "@/lib/format";
import type { RankedUser } from "@/hooks/use-leaderboard";

function Card({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="item-cell min-w-0 p-3 sm:p-4">
      <div className="text-[80%] text-[#7a8288]">{label}</div>
      <div className="mt-1 truncate text-lg font-medium text-[#f8f9fa] tabular-nums sm:text-xl">{children}</div>
    </div>
  );
}

export function StatsStrip({ stats }: { stats: { count: number; totalRap: number; totalCopies: number; top: RankedUser | undefined } }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Card label="Users Tracked">{fmt(stats.count)}</Card>
      <Card label="Total RAP"><span className="text-primary">{fmt(stats.totalRap)}</span></Card>
      <Card label="Total Limiteds">{fmt(stats.totalCopies)}</Card>
      <Card label="Top Collector">
        {stats.top ? (
          <span className="flex min-w-0 items-baseline gap-2">
            <a href={inventoryUrl(stats.top.id)} target="_blank" rel="noopener noreferrer" className="truncate text-link hover:underline focus-visible:outline-2 focus-visible:outline-ring">{stats.top.name}</a>
            <span className="shrink-0 text-sm text-primary">{fmt(stats.top.rap)}</span>
          </span>
        ) : "—"}
      </Card>
    </div>
  );
}

export function StatsSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="bg-[#30363c] p-4">
          <Skeleton className="h-3 w-20 bg-row-hover" />
          <Skeleton className="mt-2 h-6 w-28 bg-row-hover" />
        </div>
      ))}
    </div>
  );
}
