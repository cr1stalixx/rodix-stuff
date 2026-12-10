import { AlertTriangle, Inbox, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";

function Box({ icon, title, children }: { icon: React.ReactNode; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-14 text-center">
      {icon}
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Box icon={<AlertTriangle className="size-8 text-destructive" aria-hidden />} title="Couldn't load leaderboard data">
      <p className="text-sm text-muted-foreground">{message}</p>
      <Button size="sm" className="mt-2" onClick={onRetry}>Retry</Button>
    </Box>
  );
}

export function EmptyState() {
  return <Box icon={<Inbox className="size-8 text-muted-foreground" aria-hidden />} title="No data yet" />;
}

export function NoResults({ query, onClear }: { query: string; onClear: () => void }) {
  return (
    <Box icon={<SearchX className="size-8 text-muted-foreground" aria-hidden />} title={`No users match "${query}"`}>
      <Button size="sm" variant="secondary" className="mt-2" onClick={onClear}>Clear search</Button>
    </Box>
  );
}
