import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

type RodixItem = {
  id?: number | string;
  name?: string;
  image?: string;
  rap?: number;
  totalQuantity?: number;
  resaleCount?: number;
  isLimited?: boolean;
  description?: string;
  creatorName?: string;
  [key: string]: unknown;
};

function formatNumber(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) ? number.toLocaleString("en-US") : "—";
}

function imageUrl(image: unknown) {
  if (typeof image !== "string" || !image) return "";
  return "/api/rodix/" + image.replace(/^\/+/, "");
}

export const Route = createFileRoute("/item/$id")({
  head: () => ({
    meta: [
      { title: "Rodix Item - Rodimons" },
      { name: "description", content: "Rodix limited item details on Rodimons." },
    ],
  }),
  component: ItemPage,
});

function ItemPage() {
  const { id } = Route.useParams();
  const [item, setItem] = useState<RodixItem | null>(null);
  const [lowestPrice, setLowestPrice] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    Promise.all([
      fetch(`/api/rodix/api/catalog/items/${encodeURIComponent(id)}`, { cache: "no-store" }).then(async (response) => {
        if (!response.ok) throw new Error(`Item request failed (${response.status})`);
        return response.json();
      }),
      fetch(`/api/rodix/api/catalog/items/${encodeURIComponent(id)}/resales`, { cache: "no-store" })
        .then(async (response) => response.ok ? response.json() : null)
        .catch(() => null),
    ]).then(([payload, resalePayload]) => {
      if (cancelled) return;
      const resolved = (payload?.item ?? payload?.data ?? payload) as RodixItem;
      if (!resolved || typeof resolved !== "object" || (resolved.id == null && !resolved.name)) {
        throw new Error("Rodix did not return this item.");
      }
      setItem(resolved);
      const listings = Array.isArray(resalePayload?.listings) ? resalePayload.listings : [];
      const prices = listings.map((listing: { price?: unknown }) => Number(listing?.price))
        .filter((price: number) => Number.isFinite(price) && price >= 0);
      setLowestPrice(prices.length ? Math.min(...prices) : null);
    }).catch((reason: unknown) => {
      if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not load this item.");
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [id]);

  return (
    <main className="min-h-screen bg-[#272b30] text-[#ddd]">
      <header className="border-b border-[#1e2124] bg-[#3a3f44] shadow-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="text-lg font-bold text-white no-underline">Rodimons</Link>
          <nav className="flex items-center gap-5 text-sm">
            <Link to="/catalog" className="text-[#ddd] hover:text-white">Catalog</Link>
            <Link to="/tradecalculator" className="text-[#ddd] hover:text-white">Trade Calculator</Link>
          </nav>
        </div>
      </header>
      <section className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-5 text-sm text-[#9aa1a8]"><Link to="/catalog" className="text-[#9ecbe8]">Catalog</Link> / Item</div>
        {loading ? (
          <div className="rounded border border-[#444b52] bg-[#30363c] p-8 text-center">Loading Rodix item…</div>
        ) : error || !item ? (
          <div className="rounded border border-[#6b3b3b] bg-[#30363c] p-8 text-center">
            <h1 className="mb-2 text-xl font-semibold text-white">Item unavailable</h1>
            <p className="mb-4 text-sm text-[#aaa]">{error || "This item could not be found in the Rodix catalog."}</p>
            <Link to="/catalog" className="text-[#9ecbe8]">Back to catalog</Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-[minmax(240px,360px)_1fr]">
            <div className="flex min-h-[300px] items-center justify-center border border-[#444b52] bg-[#30363c] p-6">
              {item.image ? <img src={imageUrl(item.image)} alt={item.name || "Rodix item"} className="max-h-[320px] max-w-full object-contain" /> : <div className="text-[#888]">No thumbnail available</div>}
            </div>
            <div className="min-w-0 border border-[#444b52] bg-[#30363c] p-6">
              <div className="text-xs uppercase tracking-wider text-[#8b949c]">Rodix limited item</div>
              <h1 className="mt-2 break-words text-2xl font-bold text-white">{item.name || `Item ${id}`}</h1>
              <div className="mt-2 text-sm text-[#9aa1a8]">Item ID: {item.id ?? id}</div>
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Stat label="Price" value={lowestPrice == null ? "No Sellers" : formatNumber(lowestPrice)} />
                <Stat label="RAP" value={formatNumber(item.rap)} />
                <Stat label="Quantity" value={formatNumber(item.totalQuantity)} />
                <Stat label="Resales" value={formatNumber(item.resaleCount)} />
              </div>
              {typeof item.description === "string" && item.description ? <p className="mt-6 whitespace-pre-wrap text-sm leading-6 text-[#bbb]">{item.description}</p> : null}
              <div className="mt-7"><Link to="/catalog" className="text-sm text-[#9ecbe8]">← Back to catalog</Link></div>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded border border-[#454c53] bg-[#272b30] p-3">
      <div className="text-xs text-[#8b949c]">{label}</div>
      <div className="mt-1 break-words text-lg font-semibold text-white">{value}</div>
    </div>
  );
}
