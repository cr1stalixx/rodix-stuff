import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/catalog")({
  head: () => ({
    meta: [
      { title: "Limited Catalog - Rodimons" },
      { name: "description", content: "Browse Rodix limited items sorted by RAP." },
    ],
  }),
  component: Catalog,
});

function Catalog() {
  return (
    <main className="min-h-screen w-full overflow-hidden bg-[#272b30]">
      <iframe
        title="Rodimons limited catalog"
        src="/catalog.html"
        className="block h-screen min-h-screen w-full border-0"
        allow="clipboard-read; clipboard-write"
      />
    </main>
  );
}
