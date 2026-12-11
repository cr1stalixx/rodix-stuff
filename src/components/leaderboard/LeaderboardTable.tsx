import { useState } from "react";
import { User, Crown, Medal } from "lucide-react";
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
  if (!src || failed) {
    return (
      <div className="absolute inset-0 grid place-items-center">
        <User className="size-16 text-white/15" aria-hidden />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={name}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="absolute inset-0 mx-auto h-full w-full max-w-[156px] object-contain drop-shadow-[0_12px_18px_rgba(0,0,0,0.25)]"
    />
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="flex items-center justify-between gap-2 border-t border-white/[0.055] py-2">
      <dt className="text-xs text-white/40">{label}</dt>
      <dd className={"truncate text-xs font-semibold tabular-nums " + (accent ?? "text-white/85")}>{value}</dd>
    </div>
  );
}

function rankClass(rank: number) {
  if (rank === 1) return "rank-first";
  if (rank === 2) return "rank-second";
  if (rank === 3) return "rank-third";
  return "";
}

export function LeaderboardTable({ rows }: Props) {
  return (
    <div className="leaderboard-grid">
      {rows.map((u) => (
        <article key={u.id} className={"leaderboard-player-card " + rankClass(u.rank)}>
          <a href={inventoryUrl(u.id)} target="_blank" rel="noopener noreferrer"
            title={`Open ${u.name}'s Rodix inventory`}
            className="group block h-full rounded-2xl text-inherit no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#62c462]">
            <div className="leaderboard-player-top">
              <span className="leaderboard-rank">
                {u.rank === 1 ? <Crown className="size-3.5" /> : u.rank <= 3 ? <Medal className="size-3.5" /> : null}
                #{fmt(u.rank)}
              </span>
              <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-white/25">ID {fmt(u.id)}</span>
            </div>
            <div className="leaderboard-avatar">
              <Avatar url={u.avatarUrl} name={u.name} />
            </div>
            <div className="px-3 pb-3 pt-1">
              <h2 className="truncate text-center text-sm font-bold text-white transition-colors group-hover:text-[#9ce39c]" title={u.name}>{u.name}</h2>
              <dl className="mt-3">
                <Stat label="Limiteds" value={fmt(u.limiteds)} />
                <Stat label="Copies" value={fmt(u.copies)} />
                <Stat label="RAP" value={fmt(u.rap)} accent="text-[#8bd58b]" />
              </dl>
            </div>
          </a>
        </article>
      ))}
    </div>
  );
}

export function TableSkeleton() {
  return (
    <div className="leaderboard-grid" aria-busy="true">
      {Array.from({ length: 10 }, (_, i) => (
        <div key={i} className="leaderboard-player-card overflow-hidden p-3">
          <Skeleton className="h-4 w-16 bg-white/[0.07]" />
          <Skeleton className="mx-auto mt-3 aspect-square w-[82%] rounded-2xl bg-white/[0.07]" />
          <Skeleton className="mx-auto mt-3 h-4 w-2/3 bg-white/[0.07]" />
          <Skeleton className="mt-4 h-3 w-full bg-white/[0.07]" />
          <Skeleton className="mt-3 h-3 w-full bg-white/[0.07]" />
        </div>
      ))}
    </div>
  );
}
