import { ExternalLink, Info, Trophy } from "lucide-react";
import { fullDate, relativeTime } from "@/lib/format";

const navItem =
  "group flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-white/65 transition-colors hover:bg-white/[0.07] hover:text-white focus-visible:outline-2 focus-visible:outline-ring";

export function Navbar({ updated, onAbout }: { updated: string | null; onAbout: () => void }) {
  return (
    <header className="leaderboard-nav sticky top-0 z-30">
      <div className="mx-auto flex h-[68px] max-w-[1240px] items-center justify-between gap-4 px-4 sm:px-6">
        <a href="/" className="flex shrink-0 items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-ring">
          <span className="grid size-9 place-items-center rounded-xl bg-[#62c462] text-lg font-black text-[#18231c] shadow-[0_4px_18px_rgba(98,196,98,0.2)]" aria-hidden>R</span>
          <span className="leading-tight">
            <span className="block text-[15px] font-bold tracking-tight text-white">RODIX</span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">Player index</span>
          </span>
        </a>

        <nav aria-label="Main navigation" className="flex items-center gap-1">
          <a href="/" aria-current="page" className={navItem + " !bg-white/[0.08] !text-white"}>
            <Trophy className="size-4 text-[#8bd58b]" aria-hidden />
            <span className="hidden sm:inline">Leaderboard</span>
          </a>
          <button type="button" onClick={onAbout} className={navItem}>
            <Info className="size-4" aria-hidden />
            <span className="hidden sm:inline">About</span>
          </button>
          <a href="https://rodix.lol" target="_blank" rel="noopener noreferrer" className={navItem}>
            <ExternalLink className="size-4" aria-hidden />
            <span className="hidden sm:inline">Rodix</span>
          </a>
        </nav>

        <div className="hidden min-w-0 shrink-0 text-right sm:block">
          <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-white/35">Data status</p>
          <p className="mt-0.5 text-xs font-medium text-white/75" title={updated ? fullDate(updated) : "Waiting for data"}>
            <span className={updated ? "mr-1.5 inline-block size-1.5 rounded-full bg-[#62c462] align-middle" : "mr-1.5 inline-block size-1.5 rounded-full bg-white/25 align-middle"} />
            {updated ? "Updated " + relativeTime(updated) : "Awaiting update"}
          </p>
        </div>
      </div>
    </header>
  );
}
