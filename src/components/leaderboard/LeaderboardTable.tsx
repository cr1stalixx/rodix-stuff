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
      className="absolute inset-0 mx-auto h-full w-full max-w-[150px] object-contain"
    />
  );
}

const GRID = "grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5";

function Stat({ label, value, className }: { label: string; value: string; className: string }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <dt className="text-[80%] text-[#7a8288]">{label}</dt>
      <dd className={`truncate tabular-nums ${className}`}>{value}</dd>
    </div>
  );
}

export function LeaderboardTable({ rows }: Props) {
  return (
    <div className={GRID}>
      {rows.map((u) => (
        <article key={u.id} className="item-cell pb-2">
          <a href={inventoryUrl(u.id)} target="_blank" rel="noopener noreferrer" title={`User #${u.id}`}
            className="block text-inherit no-underline hover:text-white focus-visible:outline-2 focus-visible:outline-ring">
            <h2 className="truncate bg-[#30363c] px-2 py-1 text-[1rem] font-medium leading-tight text-[#f8f9fa]">{u.name}</h2>
            <div className="item-img-bg relative mx-auto aspect-square w-full border-y border-[#1e2124] py-2">
              <Avatar url={u.avatarUrl} name={u.name} />
            </div>
            <dl className="px-2 pt-1">
              <Stat label="Rank" value={`#${u.rank}`} className="font-bold text-[#f8f9fa]" />
              <Stat label="Limiteds" value={fmt(u.limiteds)} className="text-[#5bc0de]" />
              <Stat label="Copies" value={fmt(u.copies)} className="text-[#5bc0de]" />
              <Stat label="RAP" value={fmt(u.rap)} className="text-[#62c462]" />
            </dl>
          </a>
        </article>
      ))}
    </div>
  );
}

export function TableSkeleton() {
  return (
    <div className={GRID} aria-busy="true">
      {Array.from({ length: 10 }, (_, i) => (
        <Skeleton key={i} className="aspect-[4/5] w-full rounded-none bg-[#30363c]" />
      ))}
    </div>
  );
}
