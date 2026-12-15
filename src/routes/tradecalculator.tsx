import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/tradecalculator")({
  head: () => ({
    meta: [
      { title: "Trade Calculator - Rodimons" },
      { name: "description", content: "Calculate Rodix trades using RAP and Robux." },
    ],
  }),
  component: TradeCalculator,
});

function TradeCalculator() {
  return (
    <main className="min-h-screen w-full overflow-hidden bg-[#272b30]">
      <iframe
        title="Rodimons Trade Calculator"
        src="/tradecalculator.html"
        className="block h-screen min-h-screen w-full border-0"
        allow="clipboard-read; clipboard-write"
      />
    </main>
  );
}
