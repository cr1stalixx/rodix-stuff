import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Richest Rodimons Players Leaderboard." },
      { name: "description", content: "Browse the player leaderboard." },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <main className="min-h-screen w-full overflow-hidden bg-[#272b30]">
      <iframe
        title="Player leaderboard"
        src="/rolimons-reference.html"
        className="block h-screen min-h-screen w-full border-0"
        allow="clipboard-read; clipboard-write"
      />
    </main>
  );
}
