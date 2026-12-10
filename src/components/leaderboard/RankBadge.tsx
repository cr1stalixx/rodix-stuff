import { cn } from "@/lib/utils";

const medal: Record<number, string> = {
  1: "bg-gold text-primary-foreground",
  2: "bg-silver text-primary-foreground",
  3: "bg-bronze text-primary-foreground",
};

export function RankBadge({ rank }: { rank: number }) {
  if (medal[rank])
    return (
      <span className={cn("inline-grid size-6 place-items-center rounded-full text-xs font-bold", medal[rank])} aria-label={`Rank ${rank}`}>
        {rank}
      </span>
    );
  return <span className="text-muted-foreground tabular-nums">{rank}</span>;
}
