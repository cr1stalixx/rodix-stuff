import { ArrowDownWideNarrow, ArrowUpWideNarrow, Search, X } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fmt } from "@/lib/format";
import type { SortDir, SortKey } from "@/hooks/use-leaderboard";

export const PAGE_SIZES = [25, 50, 100] as const;

interface Props {
  value: string;
  onChange: (v: string) => void;
  size: number;
  onSize: (n: number) => void;
  from: number;
  to: number;
  total: number;
  sort: SortKey;
  dir: SortDir;
  onSort: (key: SortKey) => void;
  onToggleDir: () => void;
}

export function Toolbar({ value, onChange, size, onSize, from, to, total, sort, dir, onSort, onToggleDir }: Props) {
  return (
    <div className="leaderboard-toolbar">
      <div className="leaderboard-search">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/35" aria-hidden />
        <input
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Search players by username or ID..."
          aria-label="Search username or ID"
          className="h-11 w-full rounded-xl border border-white/[0.08] bg-[#20252b] pl-10 pr-10 text-sm text-white placeholder:text-white/35 outline-none transition focus:border-[#62c462]/60 focus:ring-2 focus:ring-[#62c462]/10 [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button type="button" aria-label="Clear search" onClick={() => onChange("")}
            className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-white/45 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-ring">
            <X className="size-4" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2">
          <span className="hidden text-xs font-medium text-white/40 sm:inline">Sort</span>
          <Select value={sort} onValueChange={(v) => onSort(v as SortKey)}>
            <SelectTrigger aria-label="Sort players by" className="h-11 w-[142px] rounded-xl border-white/[0.08] bg-[#20252b] text-sm text-white focus:ring-[#62c462]/30">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="rap">RAP</SelectItem>
              <SelectItem value="rank">Rank</SelectItem>
              <SelectItem value="name">Username</SelectItem>
              <SelectItem value="limiteds">Limiteds</SelectItem>
              <SelectItem value="copies">Copies</SelectItem>
            </SelectContent>
          </Select>
          <button type="button" onClick={onToggleDir} aria-label={dir === "desc" ? "Switch to ascending order" : "Switch to descending order"}
            title={dir === "desc" ? "Descending" : "Ascending"}
            className="grid size-11 place-items-center rounded-xl border border-white/[0.08] bg-[#20252b] text-white/65 transition hover:border-white/20 hover:text-white focus-visible:outline-2 focus-visible:outline-ring">
            {dir === "desc" ? <ArrowDownWideNarrow className="size-4" /> : <ArrowUpWideNarrow className="size-4" />}
          </button>
        </div>

        <label className="flex items-center gap-2">
          <span className="hidden text-xs font-medium text-white/40 sm:inline">Show</span>
          <Select value={String(size)} onValueChange={(v) => onSize(Number(v))}>
            <SelectTrigger aria-label="Rows per page" className="h-11 w-[88px] rounded-xl border-white/[0.08] bg-[#20252b] text-sm text-white focus:ring-[#62c462]/30">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZES.map((n) => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}
            </SelectContent>
          </Select>
        </label>
      </div>

      <p className="col-span-full text-xs tabular-nums text-white/40" aria-live="polite">
        {total === 0 ? "No players found" : <>Showing <span className="font-semibold text-white/70">{fmt(from)}–{fmt(to)}</span> of <span className="font-semibold text-white/70">{fmt(total)}</span> players</>}
      </p>
    </div>
  );
}
