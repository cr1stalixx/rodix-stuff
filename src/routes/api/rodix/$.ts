import { createFileRoute } from "@tanstack/react-router";

// rodix.lol sends no CORS headers and marks its images same-origin only, so
// browser pages read its public API and images through this read-only relay.
const UPSTREAM = "https://www.rodix.lol";
const JSON_PATHS = [
  /^api\/users\/\d+\/(profile|inventory)$/,
  /^api\/catalog\/items\/\d+$/,
  /^api\/catalog\/items\/\d+\/resales$/,
  /^api\/catalog\/search$/,
  /^api\/items\/players$/,
];
const IMAGE_PATH =
  /^(avatars|avatar-images|catalog-assets|community-images|assets\/avatar-items)\/[A-Za-z0-9_\-/]+\.(png|jpe?g|webp)$/;

export const Route = createFileRoute("/api/rodix/$")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const path = params._splat ?? "";
        const isJson = JSON_PATHS.some((re) => re.test(path));
        const isImage = !isJson && IMAGE_PATH.test(path);
        if (!isJson && !isImage) return new Response("Not found", { status: 404 });

        let upstream: Response;
        try {
          const incomingUrl = new URL(request.url);
          const query = isJson ? incomingUrl.search : "";
          upstream = await fetch(`${UPSTREAM}/${path}${query}`, {
            headers: { accept: isJson ? "application/json" : "image/*" },
            cache: "no-store",
          });
        } catch {
          return new Response("Upstream unavailable", { status: 502 });
        }
        if (!upstream.ok) return new Response("Upstream error", { status: upstream.status });

        const type = upstream.headers.get("content-type") ?? "";
        if (isJson ? !type.includes("json") : !type.startsWith("image/")) {
          return new Response("Unexpected upstream response", { status: 502 });
        }
        return new Response(upstream.body, {
          headers: {
            "content-type": type,
            "cache-control": isJson ? "no-store" : "public, max-age=14400",
            "x-content-type-options": "nosniff",
          },
        });
      },
    },
  },
});
