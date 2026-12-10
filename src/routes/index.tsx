import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "rodix — WIP" },
      { name: "description", content: "rodix — work in progress." },
      { property: "og:title", content: "rodix — WIP" },
      { property: "og:description", content: "rodix — work in progress." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="flex min-h-screen flex-col bg-background px-6 py-8 text-foreground sm:px-12">
      <header className="flex items-center justify-between border-b border-border pb-6">
        <span className="text-lg font-semibold tracking-tight">rodix</span>
        <span className="text-sm text-muted-foreground">WIP</span>
      </header>
      <main className="flex flex-1 flex-col justify-center py-16">
        <h1 className="text-[22vw] font-black leading-none tracking-tighter sm:text-[16vw]">
          rodix<span className="text-primary">.</span>
        </h1>
        <p className="mt-8 text-2xl font-semibold uppercase tracking-[0.4em] text-primary sm:text-3xl">
          WIP
        </p>
      </main>
      <footer className="border-t border-border pt-6 text-sm text-muted-foreground">
        © {new Date().getFullYear()} rodix
      </footer>
    </div>
  );
}
