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

export function Pagination({ page, total, onPage }: { page: number; total: number; onPage: (p: number) => void }) {
  if (total <= 1) return null;
  return (
    <nav aria-label="Pagination">
      <ul className="rl-pager">
        <li><button type="button" aria-label="Previous page" disabled={page === 1} onClick={() => onPage(page - 1)}>&#9664;</button></li>
        {pageList(page, total).map((p, i) =>
          p === "…" ? <li key={`e${i}`}><span className="ellipse">…</span></li> : (
            <li key={p}>
              <button type="button" aria-current={p === page ? "page" : undefined} onClick={() => onPage(p)}>{p}</button>
            </li>
          ),
        )}
        <li><button type="button" aria-label="Next page" disabled={page === total} onClick={() => onPage(page + 1)}>&#9654;</button></li>
      </ul>
    </nav>
  );
}
