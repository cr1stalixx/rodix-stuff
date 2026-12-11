import { Search, X } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fmt } from "@/lib/format";

export const PAGE_SIZES = [25, 50, 100] as const;

interface Props {
  value: string;
  onChange: (v: string) => void;
  size: number;
  onSize: (n: number) => void;
  from: number;
  to: number;
  total: number;
}

export function Toolbar({ value, onChange, size, onSize, from, to, total }: Props) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative w-full sm:max-w-xs">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input
          type="search" value={value} onChange={(e) => onChange(e.target.value)}
          placeholder="Search username or ID..." aria-label="Search username or ID"
          className="h-9 w-full rounded border border-[#1e2124] bg-[#3a3f44] text-[#ddd] pl-8 pr-8 text-sm placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button type="button" aria-label="Clear search" onClick={() => onChange("")}
            className="absolute right-1.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
            <X className="size-4" />
          </button>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 sm:ml-auto sm:justify-end">
        <span className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
          {total === 0 ? "No results" : `Showing ${fmt(from)}-${fmt(to)} of ${fmt(total)}`}
        </span>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="hidden sm:inline">Rows per page</span>
          <Select value={String(size)} onValueChange={(v) => onSize(Number(v))}>
            <SelectTrigger aria-label="Rows per page" className="h-9 w-20 border-[#1e2124] bg-[#3a3f44] text-[#ddd] focus-visible:ring-ring"><SelectValue /></SelectTrigger>
            <SelectContent>
              {PAGE_SIZES.map((n) => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}
            </SelectContent>
          </Select>
        </label>
      </div>
    </div>
  );
}
