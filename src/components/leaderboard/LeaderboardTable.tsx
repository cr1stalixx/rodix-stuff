import { useState } from "react";
import { User } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { fmt, inventoryUrl } from "@/lib/format";
import type { RankedUser, SortDir, SortKey } from "@/hooks/use-leaderboard";

interface Props {
  rows: RankedUser[];
  sort: SortKey;
  dir: SortDir;
  onSort: (k: SortKey) => void;
}

const RODIX = "https://www.rodix.lol";

function Avatar({ url, name }: { url?: string | undefined; name: string }) {
  const [failed, setFailed] = useState(false);
  const src = url ? (url.startsWith("http") ? url : RODIX + url) : null;
  if (!src || failed)
    return (
      <div className="absolute inset-0 grid place-items-center">
        <User className="size-16 text-white/15" aria-hidden />
      </div>
    );
  return (
    <img
      src={src} alt={name} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)}
      className="absolute inset-0 h-full w-full object-contain p-2"
    />
  );
}

const GRID = "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";

function Stat({ label, value, className }: { label: string; value: string; className: string }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={`text-[13px] tabular-nums ${className}`}>{value}</dd>
    </div>
  );
}

export function LeaderboardTable({ rows }: Props) {
  return (
    <div className={GRID}>
      {rows.map((u) => (
        <article key={u.id} className="overflow-hidden bg-[#2d3238] shadow-lg shadow-black/30">
          <h2 className="truncate bg-[#262a30] px-2 py-1.5 text-[15px] font-semibold">
            <a
              href={inventoryUrl(u.id)} target="_blank" rel="noopener noreferrer" title={`User #${u.id}`}
              className="hover:text-link focus-visible:outline-2 focus-visible:outline-ring"
            >
              {u.name}
            </a>
          </h2>
          <div className="relative aspect-[5/4] bg-gradient-to-b from-[#3d4248] to-[#2b2f35]">
            <Avatar url={u.avatarUrl} name={u.name} />
          </div>
          <dl className="space-y-1 px-2 py-2.5">
            <Stat label="Rank" value={`#${u.rank}`} className="font-bold text-foreground" />
            <Stat label="Limiteds" value={fmt(u.limiteds)} className="text-link" />
            <Stat label="Copies" value={fmt(u.copies)} className="text-link" />
            <Stat label="RAP" value={fmt(u.rap)} className="font-medium text-primary" />
          </dl>
        </article>
      ))}
    </div>
  );
}

export function TableSkeleton() {
  return (
    <div className={GRID} aria-busy="true">
      {Array.from({ length: 10 }, (_, i) => (
        <Skeleton key={i} className="aspect-[4/5] w-full rounded-none bg-[#2d3238]" />
      ))}
    </div>
  );
}
