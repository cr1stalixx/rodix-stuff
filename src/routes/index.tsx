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
import { ArrowDown, ChartNoAxesCombined, Sparkles } from "lucide-react";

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
      { title: "Rodix — RAP Leaderboard" },
      { name: "description", content: "Explore the richest players on rodix.lol, ranked by their limited item RAP." },
      { property: "og:title", content: "Rodix — RAP Leaderboard" },
      { property: "og:description", content: "Explore the richest players on rodix.lol, ranked by their limited item RAP." },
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

  const onSort = (key: SortKey) => {
    const nextDir = key === sort ? (dir === "desc" ? "asc" : "desc") : key === "name" ? "asc" : "desc";
    update({ sort: key, dir: nextDir, page: 1 });
  };
  const onToggleDir = () => update({ dir: dir === "desc" ? "asc" : "desc", page: 1 });
  const onPage = (p: number) => {
    update({ page: p });
    tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const clear = () => setInput("");

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar updated={updated} onAbout={() => setAboutOpen(true)} />
      <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 pb-10 pt-7 sm:px-6 lg:pt-10">
        <section className="leaderboard-hero relative mb-5 overflow-hidden rounded-[26px] border border-white/[0.09] px-5 py-8 sm:px-8 sm:py-10 lg:px-11 lg:py-12">
          <div className="hero-orb hero-orb-one" />
          <div className="hero-orb hero-orb-two" />
          <div className="relative z-10 max-w-3xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/[0.08] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-200">
              <Sparkles className="size-3.5" /> Rodix player rankings
            </div>
            <h1 className="text-[clamp(2rem,5vw,3.35rem)] font-extrabold leading-[1.05] tracking-[-0.045em] text-white">The richest players<span className="text-emerald-300">.</span></h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-white/55 sm:text-base">Discover the top collectors on Rodix, ranked by the total RAP of their limiteds. Find a player, check their stats, and explore their inventory.</p>
            <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-white/40">
              <span className="inline-flex items-center gap-2"><ChartNoAxesCombined className="size-4 text-emerald-300" /> Live leaderboard data</span>
              <span className="hidden size-1 rounded-full bg-white/25 sm:block" />
              <span>Independent community project</span>
            </div>
          </div>
          <div className="hero-rank-art" aria-hidden="true"><div className="hero-rank-ring"><div className="hero-rank-inner"><span>R</span><small>RANKED</small></div></div><div className="hero-rank-glow" /></div>
        </section>

        <section aria-label="Leaderboard statistics" className="mb-5">
          {status === "loading" ? <StatsSkeleton /> : <StatsStrip stats={stats} />}
        </section>

        <div className="mb-4 flex items-end justify-between gap-4">
          <div><p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-300/75">Explore the rankings</p><h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">Player leaderboard</h2></div>
          <div className="hidden items-center gap-1.5 text-xs text-white/35 sm:flex"><ArrowDown className="size-3.5" /> Highest RAP first</div>
        </div>

        {status === "error" ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#111923]"><ErrorState message={error ?? ""} onRetry={reload} /></div>
        ) : (
          <>
            <Toolbar value={input} onChange={setInput} size={size}
              onSize={(n) => update({ size: n, page: 1 })} from={from} to={to} total={sorted.length}
              sort={sort} dir={dir} onSort={onSort} onToggleDir={onToggleDir} />
            <div className="my-4"><Pagination page={page} total={totalPages} onPage={onPage} /></div>
            <div ref={tableRef} className="scroll-mt-24">
              {status === "loading" ? <TableSkeleton />
                : ranked.length === 0 ? <div className="rounded-2xl border border-white/[0.08] bg-[#111923]"><EmptyState /></div>
                : sorted.length === 0 ? <div className="rounded-2xl border border-white/[0.08] bg-[#111923]"><NoResults query={q} onClear={clear} /></div>
                : <LeaderboardTable rows={rows} sort={sort} dir={dir} onSort={onSort} />}
            </div>
            <div className="mt-4"><Pagination page={page} total={totalPages} onPage={onPage} /></div>
          </>
        )}
      </main>
      <footer className="mt-6 border-t border-white/[0.07] bg-[#0e141c]/80">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-2 px-4 py-6 text-xs text-white/35 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>Rodix is an independent project and is not affiliated with Roblox or Rolimon's. Data may be delayed or incomplete.</p>
          {updated && <p className="shrink-0" title={fullDate(updated)}>Last data refresh: {fullDate(updated)}</p>}
        </div>
      </footer>
      <AboutDialog open={aboutOpen} onOpenChange={setAboutOpen} />
    </div>
  );
}
