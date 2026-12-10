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

const btn = "inline-grid h-9 min-w-9 place-items-center bg-[#2d3238] px-2 text-sm tabular-nums text-foreground hover:bg-[#3d4248] disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-ring";

export function Pagination({ page, total, onPage }: { page: number; total: number; onPage: (p: number) => void }) {
  if (total <= 1) return null;
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center gap-1.5">
      <button type="button" className={btn} aria-label="Previous page" disabled={page === 1} onClick={() => onPage(page - 1)}>&#9664;</button>
      {pageList(page, total).map((p, i) =>
        p === "…" ? <span key={`e${i}`} className="px-1.5 text-muted-foreground">...</span> : (
          <button key={p} type="button" aria-current={p === page ? "page" : undefined} onClick={() => onPage(p)}
            className={cn(btn, p === page && "bg-[#14181d] font-semibold")}>{p}</button>
        ),
      )}
      <button type="button" className={btn} aria-label="Next page" disabled={page === total} onClick={() => onPage(page + 1)}>&#9654;</button>
    </nav>
  );
}
