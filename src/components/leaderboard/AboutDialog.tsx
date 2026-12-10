import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function AboutDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-card">
        <DialogHeader>
          <DialogTitle>About this leaderboard</DialogTitle>
          <DialogDescription>How the rankings are put together.</DialogDescription>
        </DialogHeader>
        <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
          <li>Data is collected from <span className="text-foreground">public inventories</span> on rodix.lol.</li>
          <li><span className="text-foreground">RAP</span> means Recent Average Price — the average price a limited item recently sold for.</li>
          <li><span className="text-foreground">Total RAP</span> is the sum of (RAP × copies) across every limited item a user owns.</li>
          <li>The data is <span className="text-foreground">updated manually</span>, so it may be out of date.</li>
        </ul>
      </DialogContent>
    </Dialog>
  );
}
