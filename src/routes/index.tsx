import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { filterUsers, sortUsers, useLeaderboard, type SortKey } from "@/hooks/use-leaderboard";
import { fullDate } from "@/lib/format";
import { Navbar } from "@/components/leaderboard/Navbar";
import { StatsSkeleton, StatsStrip } from "@/components/leaderboard/StatsStrip";
import { PAGE_SIZES, Toolbar } from "@/components/leaderboard/Toolbar";
import { LeaderboardTable, TableSkeleton } from "@/components/leaderboard/LeaderboardTable";
import { Pagination } from "@/components/leaderboard/Pagination";
import { EmptyState, ErrorState, NoResults } from "@/components/leaderboard/States";
import { AboutDialog } from "@/components/leaderboard/AboutDialog";

const searchSchema = z.object({
  q: z.string().optional().catch(undefined),
  page: z.coerce.number().optional().catch(undefined),
  size: z.coerce.number().optional().catch(undefined),
  sort: z.string().optional().catch(undefined),
  dir: z.string().optional().catch(undefined),
});

const SORT_KEYS: SortKey[] = ["rank", "name", "limiteds", "copies", "rap"];

export const Route = createFileRoute("/")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Rodix RAP Leaderboard" },
      { name: "description", content: "Public RAP leaderboard for rodix.lol" },
      { property: "og:title", content: "Rodix RAP Leaderboard" },
      { property: "og:description", content: "Public RAP leaderboard for rodix.lol" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { status, error, updated, ranked, stats, reload } = useLeaderboard();
  const [aboutOpen, setAboutOpen] = useState(false);
  const tableRef = useRef<HTMLDivElement>(null);

  const q = search.q ?? "";
  const size = PAGE_SIZES.includes(search.size as 25) ? (search.size as number) : 50;
  const sort: SortKey = SORT_KEYS.includes(search.sort as SortKey) ? (search.sort as SortKey) : "rap";
  const dir = search.dir === "asc" ? "asc" : "desc";

  type Patch = { q?: string; page?: number; size?: number; sort?: SortKey; dir?: "asc" | "desc" };
  const update = (patch: Patch) => {
    void navigate({
      to: ".",
      replace: true,
      resetScroll: false,
      search: (prev) => {
        const next = { ...prev, ...patch };
        return {
          q: next.q || undefined,
          page: next.page && next.page > 1 ? next.page : undefined,
          size: next.size && next.size !== 50 ? next.size : undefined,
          sort: next.sort && next.sort !== "rap" ? next.sort : undefined,
          dir: next.dir === "asc" ? "asc" : undefined,
        };
      },
    });
  };

  // Debounced search input
  const [input, setInput] = useState(q);
  useEffect(() => setInput(q), [q]);
  useEffect(() => {
    if (input === q) return;
    const t = setTimeout(() => update({ q: input, page: 1 }), 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input]);

  const filtered = useMemo(() => filterUsers(ranked, q), [ranked, q]);
  const sorted = useMemo(() => sortUsers(filtered, sort, dir), [filtered, sort, dir]);
  const totalPages = Math.max(1, Math.ceil(sorted.length / size));
  const page = Math.min(Math.max(1, Math.floor(search.page ?? 1)), totalPages);
  const rows = sorted.slice((page - 1) * size, page * size);
  const from = sorted.length ? (page - 1) * size + 1 : 0;
  const to = Math.min(page * size, sorted.length);

  const onSort = (k: SortKey) => {
    const nextDir = k === sort ? (dir === "desc" ? "asc" : "desc") : k === "name" ? "asc" : "desc";
    update({ sort: k, dir: nextDir, page: 1 });
  };
  const onPage = (p: number) => {
    update({ page: p });
    tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const clear = () => setInput("");

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar updated={updated} onAbout={() => setAboutOpen(true)} />
      <main className="mx-auto w-full max-w-[1200px] flex-1 space-y-4 p-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Limited RAP Leaderboard</h1>
          <p className="text-sm text-muted-foreground">Ranking of rodix.lol users by total limited RAP</p>
        </div>

        {status === "error" ? (
          <div className="rounded-md border border-border bg-card">
            <ErrorState message={error ?? ""} onRetry={reload} />
          </div>
        ) : (
          <>
            {status === "loading" ? <StatsSkeleton /> : <StatsStrip stats={stats} />}
            <Toolbar value={input} onChange={setInput} size={size}
              onSize={(n) => update({ size: n, page: 1 })} from={from} to={to} total={sorted.length} />
            <div ref={tableRef} className="scroll-mt-16 overflow-x-auto rounded-md border border-border bg-card">
              {status === "loading" ? <TableSkeleton />
                : ranked.length === 0 ? <EmptyState />
                : sorted.length === 0 ? <NoResults query={q} onClear={clear} />
                : <LeaderboardTable rows={rows} sort={sort} dir={dir} onSort={onSort} />}
            </div>
            <Pagination page={page} total={totalPages} onPage={onPage} />
          </>
        )}
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto max-w-[1200px] space-y-1 p-4 text-xs text-muted-foreground">
          <p>Not affiliated with rodix.lol. Data is scraped periodically and may be out of date.</p>
          {updated && <p>Last updated: {fullDate(updated)}</p>}
        </div>
      </footer>
      <AboutDialog open={aboutOpen} onOpenChange={setAboutOpen} />
    </div>
  );
}
