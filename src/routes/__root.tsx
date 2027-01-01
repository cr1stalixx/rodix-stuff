import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Content routes can override these defaults with their own page-specific metadata.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Rodimon's - Rodix Trading Website" },
      { name: "description", content: "Rodix Trading Website with item values, players, trade calculator, limiteds catalog, leaderboard and much more!" },
      { name: "author", content: "Crystal" },
      { property: "og:title", content: "Rodimon's - Rodix Trading Website" },
      { property: "og:description", content: "Rodix Trading Website with item values, players, trade calculator, limiteds catalog, leaderboard and much more!" },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://rodix-stuff.lovable.app/images/d6aa6acb-6a85-4713-ae7b-d8bb07426e1d.webp" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@cr1stalixx" },
      { name: "twitter:image", content: "https://rodix-stuff.lovable.app/images/d6aa6acb-6a85-4713-ae7b-d8bb07426e1d.webp" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
      </head>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html: `(() => {
              const removeLovableBadge = () => {
                document.getElementById("lovable-badge")?.remove();
              };
              removeLovableBadge();
              new MutationObserver(removeLovableBadge).observe(document.documentElement, {
                childList: true,
                subtree: true,
              });
            })();`,
          }}
        />
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  useEffect(() => {
    const announcementId = "rodimons-shutdown-announcement";
    const styleId = "rodimons-shutdown-announcement-styles";
    const attachedFrames = new WeakSet<HTMLIFrameElement>();

    const removeLovableBadge = (doc: Document) => {
      doc.querySelectorAll("#lovable-badge").forEach((badge) => badge.remove());
    };

    const installAnnouncement = (doc: Document, anchor: Element) => {
      if (doc.getElementById(announcementId)) return;

      if (!doc.getElementById(styleId)) {
        const style = doc.createElement("style");
        style.id = styleId;
        style.textContent = `
          #${announcementId} {
            display: block;
            width: 100%;
            box-sizing: border-box;
            margin: 16px 0 0;
            padding: 12px 20px;
            border: 1px solid #f89406;
            border-radius: 0;
            background: #f89406;
            color: #fff;
            font-family: inherit;
            font-size: 15px;
            line-height: 1.5;
            text-align: center;
          }
          #${announcementId} .rodimons-shutdown-toggle {
            display: flex;
            width: 100%;
            align-items: center;
            justify-content: center;
            gap: 9px;
            padding: 0;
            border: 0;
            background: transparent;
            color: inherit;
            font: inherit;
            text-align: center;
            cursor: pointer;
          }
          #${announcementId} .rodimons-shutdown-chevron {
            display: inline-block;
            width: 8px;
            height: 8px;
            flex: 0 0 8px;
            border-right: 1.5px solid currentColor;
            border-bottom: 1.5px solid currentColor;
            transform: rotate(45deg) translateY(-2px);
            transition: transform .15s ease;
          }
          #${announcementId}[data-expanded="true"] .rodimons-shutdown-chevron {
            transform: rotate(225deg) translate(-1px, -1px);
          }
          #${announcementId} .rodimons-shutdown-details {
            max-width: 1050px;
            margin: 12px auto 2px;
            padding-top: 11px;
            border-top: 1px solid rgba(255,255,255,.35);
            color: #fff;
            text-align: left;
          }
          #${announcementId} .rodimons-shutdown-details p {
            margin: 0 0 9px;
          }
          #${announcementId} .rodimons-shutdown-details p:last-child {
            margin-bottom: 0;
          }
          @media (prefers-reduced-motion: reduce) {
            #${announcementId} .rodimons-shutdown-chevron { transition: none; }
          }
        `;
        doc.head.appendChild(style);
      }

      const banner = doc.createElement("section");
      banner.id = announcementId;
      banner.setAttribute("aria-label", "Rodimons shutdown announcement");

      const toggle = doc.createElement("button");
      toggle.type = "button";
      toggle.className = "rodimons-shutdown-toggle";
      toggle.setAttribute("aria-expanded", "false");

      const headline = doc.createElement("span");
      headline.textContent = "Rodimons will shut down on January 31, 2027.";
      const hint = doc.createElement("span");
      hint.textContent = "Click to read more";
      const chevron = doc.createElement("span");
      chevron.className = "rodimons-shutdown-chevron";
      chevron.setAttribute("aria-hidden", "true");
      toggle.append(headline, hint, chevron);

      const details = doc.createElement("div");
      details.className = "rodimons-shutdown-details";
      details.hidden = true;

      const paragraphs = [
        { heading: "Why?", text: "I've decided to step away from the revival, and I think it's time to close the site too. It wasn't an easy decision, but sometimes things just come to an end. There's no anger or hard feelings towards anyone. I've simply decided it's time to move on." },
        { heading: "What should you do?", text: "Enjoy the site while it's still here. After that, you can use the built-in Rodimons on the main Rodix website. I know it might not be quite the same, but unfortunately, that's the alternative." },
        { heading: "", text: "I want to thank everyone who used the site, supported it, and helped along the way. I put a lot of time and effort into this project, and seeing people actually use and enjoy it made it all worth it." },
        { heading: "", text: "I'm genuinely glad I got to be part of this. Thank you for the memories, and goodbye. Best regards, Simoon68." }
      ];
      paragraphs.forEach(({ heading, text }) => {
        const paragraph = doc.createElement("p");
        if (heading) {
          const strong = doc.createElement("strong");
          strong.textContent = heading + " ";
          paragraph.appendChild(strong);
        }
        paragraph.appendChild(doc.createTextNode(text));
        details.appendChild(paragraph);
      });

      toggle.addEventListener("click", () => {
        const expanded = toggle.getAttribute("aria-expanded") !== "true";
        toggle.setAttribute("aria-expanded", String(expanded));
        banner.setAttribute("data-expanded", String(expanded));
        details.hidden = !expanded;
        hint.textContent = expanded ? "Click to collapse" : "Click to read more";
      });

      banner.append(toggle, details);
      anchor.insertAdjacentElement("afterend", banner);
    };

    const mountAnnouncements = () => {
      removeLovableBadge(document);

      document.querySelectorAll("iframe").forEach((frame) => {
        if (!attachedFrames.has(frame)) {
          attachedFrames.add(frame);
          frame.addEventListener("load", mountAnnouncements);
        }

        try {
          const frameDocument = frame.contentDocument;
          if (!frameDocument) return;
          removeLovableBadge(frameDocument);
          const navbar = frameDocument.querySelector("nav");
          if (navbar) installAnnouncement(frameDocument, navbar);
        } catch {
          // Cross-origin frames are intentionally left untouched.
        }
      });

      document.querySelectorAll("main > header").forEach((header) => {
        installAnnouncement(document, header);
      });
    };

    mountAnnouncements();
    const observer = new MutationObserver(mountAnnouncements);
    observer.observe(document.documentElement, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
    </QueryClientProvider>
  );
}
