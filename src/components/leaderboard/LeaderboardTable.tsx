import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { fmt, inventoryUrl } from "@/lib/format";
import type { RankedUser, SortDir, SortKey } from "@/hooks/use-leaderboard";
import { RankBadge } from "./RankBadge";

const COLS: { key: SortKey; label: string; className: string }[] = [
  { key: "rank", label: "Rank", className: "w-10 sm:w-16 text-left" },
  { key: "name", label: "User", className: "text-left" },
  { key: "limiteds", label: "Limiteds", className: "w-16 sm:w-24 text-right" },
  { key: "copies", label: "Copies", className: "w-24 text-right max-[479px]:hidden" },
  { key: "rap", label: "Total RAP", className: "w-20 sm:w-32 text-right" },
];

const medalBorder: Record<number, string> = {
  1: "border-l-gold/60", 2: "border-l-silver/60", 3: "border-l-bronze/60",
};

const cell = "px-2 py-2 sm:px-3";

interface Props {
  rows: RankedUser[];
  sort: SortKey;
  dir: SortDir;
  onSort: (k: SortKey) => void;
}

function Head({ sort, dir, onSort }: Omit<Props, "rows">) {
  return (
    <thead className="bg-table-head text-xs uppercase tracking-wide text-muted-foreground">
      <tr>
        {COLS.map((c) => {
          const active = sort === c.key;
          const Icon = !active ? ArrowUpDown : dir === "asc" ? ArrowUp : ArrowDown;
          return (
            <th key={c.key} scope="col" className={cn(cell, "font-semibold", c.className)}
              aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"}>
              <button type="button" onClick={() => onSort(c.key)}
                className={cn("inline-flex items-center gap-1 rounded uppercase hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring", active && "text-foreground")}>
                {c.label}
                <Icon className={cn("size-3", !active && "opacity-40")} aria-hidden />
              </button>
            </th>
          );
        })}
      </tr>
    </thead>
  );
}

export function LeaderboardTable({ rows, sort, dir, onSort }: Props) {
  return (
    <table className="w-full min-w-[640px] max-[479px]:min-w-0 border-collapse text-[13px] sm:text-sm">
      <Head sort={sort} dir={dir} onSort={onSort} />
      <tbody>
        {rows.map((u) => (
          <tr key={u.id} className={cn("border-b border-l-2 border-b-border border-l-transparent last:border-b-0 hover:bg-row-hover", medalBorder[u.rank])}>
            <td className={cell}><RankBadge rank={u.rank} /></td>
            <td className={cn(cell, "max-w-0")}>
              <div className="flex min-w-0 items-baseline gap-1.5">
                <a href={inventoryUrl(u.id)} target="_blank" rel="noopener noreferrer"
                  className="break-all sm:truncate font-medium text-link hover:underline focus-visible:outline-2 focus-visible:outline-ring">{u.name}</a>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums max-[479px]:hidden">#{u.id}</span>
              </div>
            </td>
            <td className={cn(cell, "text-right tabular-nums")}>{fmt(u.limiteds)}</td>
            <td className={cn(cell, "text-right tabular-nums max-[479px]:hidden")}>{fmt(u.copies)}</td>
            <td className={cn(cell, "text-right font-bold text-primary tabular-nums")}>{fmt(u.rap)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function TableSkeleton() {
  return (
    <table className="w-full min-w-[640px] max-[479px]:min-w-0 text-sm" aria-busy="true">
      <Head sort="rap" dir="desc" onSort={() => {}} />
      <tbody>
        {Array.from({ length: 10 }, (_, i) => (
          <tr key={i} className="border-b border-border last:border-b-0">
            <td className={cell}><Skeleton className="h-4 w-6 bg-row-hover" /></td>
            <td className={cell}><Skeleton className="h-4 w-40 bg-row-hover" /></td>
            <td className={cell}><Skeleton className="ml-auto h-4 w-10 bg-row-hover" /></td>
            <td className={cn(cell, "max-[479px]:hidden")}><Skeleton className="ml-auto h-4 w-10 bg-row-hover" /></td>
            <td className={cell}><Skeleton className="ml-auto h-4 w-20 bg-row-hover" /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
