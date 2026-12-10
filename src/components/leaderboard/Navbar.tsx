import { ExternalLink } from "lucide-react";
import { fullDate, relativeTime } from "@/lib/format";

export function Navbar({ updated, onAbout }: { updated: string | null; onAbout: () => void }) {
  return (
    <header className="sticky top-0 z-30 h-[52px] border-b border-border bg-nav">
      <div className="mx-auto flex h-full max-w-[1200px] items-center gap-3 px-4 sm:gap-6">
        <a href="/" className="flex shrink-0 items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-ring">
          <span className="grid size-7 place-items-center rounded-md bg-primary text-sm font-extrabold text-primary-foreground">R</span>
          <span className="hidden font-bold tracking-tight min-[400px]:inline">Rodix RAP</span>
        </a>
        <nav className="flex items-center gap-1 text-sm">
          <a href="/" aria-current="page" className="rounded-md px-2 py-1 font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring">Leaderboard</a>
          <button type="button" onClick={onAbout} className="rounded-md px-2 py-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">About</button>
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-3">
          {updated && (
            <span className="hidden truncate text-xs text-muted-foreground md:inline" title={fullDate(updated)}>
              Last updated: <span className="text-foreground">{relativeTime(updated)}</span>
            </span>
          )}
          <a
            href="https://rodix.lol" target="_blank" rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-link hover:bg-row-hover focus-visible:outline-2 focus-visible:outline-ring"
          >
            rodix.lol <ExternalLink className="size-3" aria-hidden />
          </a>
        </div>
      </div>
    </header>
  );
}
