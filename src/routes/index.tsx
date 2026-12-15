import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Rodimon's - Rodix Trading Website" },
      { name: "description", content: "Rodix Trading Website with item values, players, trade calculator, limiteds catalog, leaderboard and much more!" },
      { property: "og:title", content: "Rodimon's - Rodix Trading Website" },
      { property: "og:description", content: "Rodix Trading Website with item values, players, trade calculator, limiteds catalog, leaderboard and much more!" },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://rodix-stuff.lovable.app/images/d6aa6acb-6a85-4713-ae7b-d8bb07426e1d.webp" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@cr1stalixx" },
      { name: "twitter:image", content: "https://rodix-stuff.lovable.app/images/d6aa6acb-6a85-4713-ae7b-d8bb07426e1d.webp" },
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
