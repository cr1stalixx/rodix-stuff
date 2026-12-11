import { ExternalLink, Info, Trophy } from "lucide-react";
import { fullDate, relativeTime } from "@/lib/format";

const item =
  "flex min-w-[72px] flex-col items-center gap-0.5 px-3 py-1.5 text-[12px] text-white/50 transition-colors hover:bg-black/50 hover:text-white focus-visible:outline-2 focus-visible:outline-ring";

export function Navbar({ updated, onAbout }: { updated: string | null; onAbout: () => void }) {
  return (
    <header className="sticky top-0 z-30 bg-nav px-2">
      <div className="mx-auto flex max-w-[1200px] items-center">
        <a href="/" className="flex shrink-0 items-center gap-2 px-2 py-2 font-bold text-white focus-visible:outline-2 focus-visible:outline-ring">
          <span className="grid size-8 place-items-center rounded bg-[#62c462] text-base font-black text-[#1e2124]" aria-hidden>R</span>
          <span className="hidden text-lg sm:inline">Rodix RAP</span>
        </a>
        <nav className="mx-auto flex items-center justify-center">
          <a href="/" aria-current="page" className={item + " !text-white"}>
            <Trophy className="size-6 text-white" aria-hidden />Leaderboard
          </a>
          <button type="button" onClick={onAbout} className={item}>
            <Info className="size-6 text-white" aria-hidden />About
          </button>
          <a href="https://rodix.lol" target="_blank" rel="noopener noreferrer" className={item}>
            <ExternalLink className="size-6 text-white" aria-hidden />rodix.lol
          </a>
        </nav>
        {updated && (
          <span className="hidden shrink-0 pr-2 text-xs text-white/50 md:inline" title={fullDate(updated)}>
            Updated <span className="text-white">{relativeTime(updated)}</span>
          </span>
        )}
      </div>
    </header>
  );
}
