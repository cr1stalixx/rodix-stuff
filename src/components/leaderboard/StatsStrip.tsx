import type { ReactNode } from "react";
import { Crown, Gem, Package, Users } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { fmt, inventoryUrl } from "@/lib/format";
import type { RankedUser } from "@/hooks/use-leaderboard";

function Card({ label, value, icon }: { label: string; value: ReactNode; icon: ReactNode }) {
  return (
    <div className="leaderboard-stat">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-[0.13em] text-white/40">{label}</span>
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/[0.045] text-[#8bd58b]">{icon}</span>
      </div>
      <div className="mt-3 min-w-0 truncate text-xl font-bold tracking-tight text-white tabular-nums sm:text-2xl">{value}</div>
    </div>
  );
}

export function StatsStrip({ stats }: { stats: { count: number; totalRap: number; totalCopies: number; top: RankedUser | undefined } }) {
  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <Card label="Players tracked" value={fmt(stats.count)} icon={<Users className="size-4" />} />
      <Card label="Combined RAP" value={fmt(stats.totalRap)} icon={<Gem className="size-4" />} />
      <Card label="Limited copies" value={fmt(stats.totalCopies)} icon={<Package className="size-4" />} />
      <Card label="Top collector" icon={<Crown className="size-4" />}
        value={stats.top ? <span className="flex min-w-0 items-baseline gap-2"><a href={inventoryUrl(stats.top.id)} target="_blank" rel="noopener noreferrer" className="truncate text-[#8bd58b] hover:underline">{stats.top.name}</a><span className="shrink-0 text-xs font-semibold text-white/45">{fmt(stats.top.rap)} RAP</span></span> : "—"} />
    </div>
  );
}

export function StatsSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="leaderboard-stat">
          <Skeleton className="h-3 w-24 bg-white/[0.07]" />
          <Skeleton className="mt-4 h-7 w-32 bg-white/[0.07]" />
        </div>
      ))}
    </div>
  );
}
