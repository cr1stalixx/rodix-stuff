import { createFileRoute } from "@tanstack/react-router";

// rodix.lol sends no CORS headers and marks its images same-origin only, so the
// player page cannot read it from the browser. This relays a fixed allowlist of
// read-only public paths; anything else is refused.
const UPSTREAM = "https://www.rodix.lol";
const JSON_PATHS = [/^api\/users\/\d+\/(profile|inventory)$/, /^api\/catalog\/items\/\d+$/, /^api\/catalog\/items\/\d+\/resales$/];
const IMAGE_PATH =
  /^(avatars|avatar-images|catalog-assets|community-images|assets\/avatar-items)\/[A-Za-z0-9_\-/]+\.(png|jpe?g|webp)$/;

export const Route = createFileRoute("/api/rodix/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? "";
        const isJson = JSON_PATHS.some((re) => re.test(path));
        const isImage = !isJson && IMAGE_PATH.test(path);
        if (!isJson && !isImage) return new Response("Not found", { status: 404 });

        let upstream: Response;
        try {
          upstream = await fetch(`${UPSTREAM}/${path}`, {
            headers: { accept: isJson ? "application/json" : "image/*" },
            // Presence changes frequently; never serve a cached profile response.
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
