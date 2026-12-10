import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function pageList(page: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const out: (number | "…")[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(total - 1, page + 1);
  if (start > 2) out.push("…");
  for (let i = start; i <= end; i++) out.push(i);
  if (end < total - 1) out.push("…");
  out.push(total);
  return out;
}

const btn = "inline-grid h-8 min-w-8 place-items-center rounded-md border border-border bg-card px-2 text-sm tabular-nums hover:bg-row-hover disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-ring";

export function Pagination({ page, total, onPage }: { page: number; total: number; onPage: (p: number) => void }) {
  if (total <= 1) return null;
  return (
    <nav aria-label="Pagination" className="flex flex-col items-center justify-between gap-3 sm:flex-row">
      <span className="text-sm text-muted-foreground tabular-nums">Page {page} of {total}</span>
      <div className="flex flex-wrap items-center justify-center gap-1">
        <button type="button" className={btn} aria-label="First page" disabled={page === 1} onClick={() => onPage(1)}><ChevronsLeft className="size-4" /></button>
        <button type="button" className={btn} aria-label="Previous page" disabled={page === 1} onClick={() => onPage(page - 1)}><ChevronLeft className="size-4" /></button>
        {pageList(page, total).map((p, i) =>
          p === "…" ? <span key={`e${i}`} className="px-1 text-muted-foreground">…</span> : (
            <button key={p} type="button" aria-current={p === page ? "page" : undefined} onClick={() => onPage(p)}
              className={cn(btn, p === page && "border-primary bg-primary font-semibold text-primary-foreground hover:bg-primary")}>{p}</button>
          ),
        )}
        <button type="button" className={btn} aria-label="Next page" disabled={page === total} onClick={() => onPage(page + 1)}><ChevronRight className="size-4" /></button>
        <button type="button" className={btn} aria-label="Last page" disabled={page === total} onClick={() => onPage(total)}><ChevronsRight className="size-4" /></button>
      </div>
    </nav>
  );
}
