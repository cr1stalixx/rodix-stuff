import { createFileRoute } from "@tanstack/react-router";

const UPSTREAM = "https://www.rodix.lol";

interface InventoryEntry {
  [key: string]: any;
  item?: any;
  catalogItemId?: any;
  assetId?: any;
  itemId?: any;
  id?: any;
  serialNumbers?: any;
  serials?: any;
  collectibleItemInstances?: any;
  instances?: any;
  serialNumber?: any;
  serial?: any;
  serial_number?: any;
  copies?: any;
  quantity?: any;
  isLimited?: boolean;
}

interface ScanState {
  [key: string]: any;
  status: string;
  itemId: number;
  stock: number | null;
  copiesFound: number;
  remaining: number | null;
  scanned: number;
  privateInventoriesSkipped: number;
  startUserId: number;
  nextUserId: number | null;
  done: boolean;
  owners: Array<{
    userId: number;
    username: string | null;
    copies: number;
    serials: number[];
  }>;
  currentUserId?: number;
  error?: string;
  retryable?: boolean;
}

function inventoryItems(payload: any): InventoryEntry[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.inventory)) return payload.inventory;
  if (Array.isArray(payload?.data?.items)) return payload.data.items;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function getItemId(entry: InventoryEntry): number {
  const item = entry?.item && typeof entry.item === "object" ? entry.item : entry;
  return Number(
    item?.catalogItemId ??
      entry?.catalogItemId ??
      item?.assetId ??
      entry?.assetId ??
      item?.itemId ??
      entry?.itemId ??
      item?.id ??
      entry?.id
  );
}

function getCopies(entry: InventoryEntry): { copies: number; serials: number[] } {
  const source = Array.isArray(entry.serialNumbers)
    ? entry.serialNumbers
    : Array.isArray(entry.serials)
      ? entry.serials
      : Array.isArray(entry.collectibleItemInstances)
        ? entry.collectibleItemInstances
        : Array.isArray(entry.instances)
          ? entry.instances
          : null;

  const fallback =
    entry.serialNumber ??
    entry.serial ??
    entry.serial_number ??
    entry.item?.serialNumber ??
    entry.item?.serial ??
    null;

  const serials = (source ?? [fallback])
    .map((serial: any) =>
      serial && typeof serial === "object"
        ? serial.serialNumber ??
          serial.serial ??
          serial.number ??
          serial.collectibleItemSerialNumber
        : serial
    )
    .filter(
      (serial: any) =>
        serial !== null &&
        serial !== undefined &&
        Number.isFinite(Number(serial))
    )
    .map(Number);

  return {
    copies: Math.max(
      1,
      serials.length || Number(entry.copies) || Number(entry.quantity) || 1
    ),
    serials,
  };
}

async function getJson(url: string): Promise<any> {
  const response = await fetch(url, {
    headers: { accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    const error = new Error(`Upstream returned HTTP ${response.status}`);
    (error as any).status = response.status;
    (error as any).retryAfter = response.headers.get("retry-after");
    try {
      (error as any).payload = await response.json();
    } catch {
      // The upstream may return a non-JSON error body.
    }
    throw error;
  }
  if (!(response.headers.get("content-type") ?? "").includes("json")) {
    throw new Error("Upstream returned a non-JSON response");
  }
  return response.json();
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function getJsonWithRetry(url: string, attempts = 5): Promise<any> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await getJson(url);
    } catch (error) {
      const status = (error as any)?.status;
      // A missing user is not transient. Retry rate limits, server errors,
      // timeouts, and network failures; do not silently skip real API errors.
      if (status === 404 || (status && status !== 408 && status !== 429 && status < 500)) {
        throw error;
      }
      if (attempt >= attempts - 1) throw error;

      const retryAfter = Number((error as any)?.retryAfter);
      const delay = Number.isFinite(retryAfter) && retryAfter > 0
        ? Math.min(retryAfter * 1000, 15000)
        : Math.min(750 * 2 ** attempt, 12000);
      await wait(delay);
    }
  }
}


function livePage(itemId: number): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (html: string) => controller.enqueue(encoder.encode(html));
      const update = (data: Record<string, any>) => {
        const json = JSON.stringify(data).replace(/</g, "\\u003c");
        send(`<script>window.render(JSON.parse(${JSON.stringify(json)}));</script>`);
      };

      send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Item ${itemId} · Owner scan</title>
<style>
:root{color-scheme:dark;font:14px/1.55 ui-monospace,SFMono-Regular,Consolas,monospace;background:#0b0e14;color:#d7deea}
*{box-sizing:border-box}body{margin:0;padding:32px 18px;display:grid;place-items:start center}
main{width:min(900px,100%);border:1px solid #252d3b;border-radius:12px;background:#101620;overflow:hidden;box-shadow:0 18px 60px #0006}
header{padding:18px 22px;border-bottom:1px solid #252d3b;display:flex;align-items:center;gap:12px}
.dot{width:9px;height:9px;border-radius:50%;background:#56d69a;box-shadow:0 0 14px #56d69a88}
h1{font-size:14px;letter-spacing:.08em;text-transform:uppercase;margin:0;color:#e8edf5}
#status{margin-left:auto;color:#8da0b8}.pulse::after{content:"";display:inline-block;width:1.5em;text-align:left;animation:dots 1.2s steps(4,end) infinite}
@keyframes dots{0%{content:""}25%{content:"."}50%{content:".."}75%,100%{content:"..."}}
section{padding:18px 22px}#summary{display:flex;gap:22px;flex-wrap:wrap;color:#94a3b8;margin-bottom:16px}
#summary b{color:#e6edf7;font-weight:600}pre{margin:0;padding:18px;background:#090d13;border:1px solid #202938;border-radius:8px;white-space:pre-wrap;overflow-wrap:anywhere;color:#b9c8da;min-height:180px}
footer{padding:12px 22px;border-top:1px solid #252d3b;color:#68788e;font-size:12px}
</style></head><body><main><header><span class="dot"></span><h1>Rodimons · Live owner scan</h1><span id="status" class="pulse">Searching</span></header>
<section><div id="summary">Connecting to catalog…</div><pre id="output">{
  "status": "Searching..."
}</pre></section><footer>Live scan · Fresh public inventories · Private inventories are skipped</footer></main>
<script>
window.render=function(data){
 const status=document.getElementById('status');
 status.textContent=data.done?'Complete':data.error?'Stopped':'Searching';
 status.className=data.done||data.error?'':'pulse';
 const fields=['scanned','copiesFound','remaining','privateInventoriesSkipped'];
 document.getElementById('summary').innerHTML=fields.filter(k=>data[k]!==undefined).map(k=>'<span>'+k+': <b>'+data[k]+'</b></span>').join('')+(data.currentUserId?'<span>checking user: <b>'+data.currentUserId+'</b></span>':'');
 document.getElementById('output').textContent=JSON.stringify(data,null,2);
};
</script>`);

      const state: ScanState = {
        status: "Searching...",
        itemId,
        stock: null,
        copiesFound: 0,
        remaining: null,
        scanned: 0,
        privateInventoriesSkipped: 0,
        startUserId: 1,
        nextUserId: 1,
        done: false,
        owners: [],
      };
      try {
        const itemPayload = await getJson(`${UPSTREAM}/api/catalog/items/${itemId}`);
        const catalogItem = itemPayload?.item ?? itemPayload?.data?.item ?? itemPayload?.data ?? itemPayload;
        const stock = Number(catalogItem?.totalQuantity);
        if (!Number.isSafeInteger(stock) || stock < 0) throw new Error("The catalog response did not contain a valid totalQuantity.");
        state.stock = stock;
        state.remaining = stock;
        if (stock === 0) {
          state.status = "Complete";
          state.done = true;
          state.nextUserId = null;
          update(state);
          send("</body></html>");
          controller.close();
          return;
        }
        update(state);

        let userId = 1;
        while (state.copiesFound < stock) {
          state.currentUserId = userId;
          let inventory: any;
          try {
            inventory = await getJsonWithRetry(`${UPSTREAM}/api/users/${userId}/inventory`);
          } catch (error) {
            if ((error as any)?.status === 404 || ((error as any)?.status === 403 && (error as any)?.payload?.canViewInventory === false)) {
              if ((error as any)?.status === 403) state.privateInventoriesSkipped += 1;
              state.scanned += 1;
              userId += 1;
              state.nextUserId = userId;
              if (state.scanned % 10 === 0) update(state);
              continue;
            }
            throw new Error(`Inventory request failed for user ${userId}: ${error instanceof Error ? error.message : String(error)}`);
          }

          let entries = inventoryItems(inventory);
          if (entries.some((entry) => typeof entry?.isLimited === "boolean")) entries = entries.filter((entry) => entry.isLimited === true);
          const matches = entries.filter((entry) => entry && typeof entry === "object" && getItemId(entry) === itemId);
          if (matches.length) {
            let userCopies = 0;
            const serials: number[] = [];
            for (const match of matches) {
              const details = getCopies(match);
              userCopies += details.copies;
              serials.push(...details.serials);
            }
            if (userCopies > 0) {
              let username: string | null = null;
              try {
                const profile = await getJson(`${UPSTREAM}/api/users/${userId}/profile`);
                const data = profile?.profile ?? profile?.user ?? profile?.data?.profile ?? profile?.data?.user ?? profile?.data ?? profile;
                const name = data?.username ?? data?.userName ?? data?.name ?? profile?.username ?? profile?.userName;
                if (typeof name === "string" && name.trim()) username = name.trim();
              } catch {}
              const countedCopies = Math.min(userCopies, stock - state.copiesFound);
              state.owners.push({ userId, username, copies: countedCopies, serials: [...new Set(serials)].slice(0, countedCopies) });
              state.copiesFound += countedCopies;
              state.remaining = Math.max(0, stock - state.copiesFound);
              update(state);
            }
          }
          state.scanned += 1;
          userId += 1;
          state.nextUserId = userId;
          if (state.scanned % 10 === 0) update(state);
        }
        state.status = "Complete";
        state.done = true;
        state.nextUserId = null;
        delete state.currentUserId;
        update(state);
      } catch (error) {
        state.status = "Stopped";
        state.error = error instanceof Error ? error.message : String(error);
        state.retryable = true;
        update(state);
      }
      send("</body></html>");
      controller.close();
    },
  });
  return new Response(stream, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store, no-transform",
      "x-content-type-options": "nosniff",
      "x-accel-buffering": "no",
    },
  });
}

export const Route = createFileRoute("/api/catalog/owners")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const requestedItemId = Number(url.searchParams.get("id"));

        if (!Number.isSafeInteger(requestedItemId) || requestedItemId <= 0) {
          return Response.json(
            { error: "A valid item id is required." },
            { status: 400 }
          );
        }

        if ((request.headers.get("accept") ?? "").includes("text/html")) {
          return livePage(requestedItemId);
        }

        try {
          // Read stock first so the scan knows exactly how many copies to find.
          const itemPayload = await getJson(
            `${UPSTREAM}/api/catalog/items/${requestedItemId}`
          );
          const catalogItem =
            itemPayload?.item ??
            itemPayload?.data?.item ??
            itemPayload?.data ??
            itemPayload;
          const stock = Number(catalogItem?.totalQuantity);

          if (!Number.isSafeInteger(stock) || stock < 0) {
            return Response.json(
              {
                error: "The catalog response did not contain a valid totalQuantity.",
                itemId: requestedItemId,
              },
              { status: 502 }
            );
          }

          if (stock === 0) {
            return Response.json(
              {
                itemId: requestedItemId,
                stock,
                copiesFound: 0,
                remaining: 0,
                scanned: 0,
                startUserId: 1,
                nextUserId: null,
                done: true,
                owners: [],
              },
              { headers: { "cache-control": "no-store" } }
            );
          }

          const owners: Array<{
            userId: number;
            username: string | null;
            copies: number;
            serials: number[];
          }> = [];

          let copiesFound = 0;
          let scanned = 0;
          let privateInventoriesSkipped = 0;
          let userId = 1;

          // Keep scanning automatically until every catalog copy has been located.
          // There is deliberately no arbitrary player-ID or batch-size ceiling.
          while (copiesFound < stock) {
            let inventory: any;

            try {
              inventory = await getJsonWithRetry(
                `${UPSTREAM}/api/users/${userId}/inventory`
              );
            } catch (error) {
              if (
                (error as any)?.status === 404 ||
                ((error as any)?.status === 403 &&
                  (error as any)?.payload?.canViewInventory === false)
              ) {
                if ((error as any)?.status === 403) {
                  privateInventoriesSkipped += 1;
                }
                scanned += 1;
                userId += 1;
                continue;
              }

              return Response.json(
                {
                  error: "A live inventory request failed after retries; scan stopped before completion.",
                  upstreamStatus: (error as any)?.status ?? null,
                  upstreamError: error instanceof Error ? error.message : String(error),
                  itemId: requestedItemId,
                  stock,
                  copiesFound,
                  remaining: Math.max(0, stock - copiesFound),
                  scanned,
                  privateInventoriesSkipped,
                  nextUserId: userId,
                  retryable: true,
                  owners,
                },
                {
                  status: 502,
                  headers: { "cache-control": "no-store" },
                }
              );
            }

            let entries = inventoryItems(inventory);
            if (entries.some((entry) => typeof entry?.isLimited === "boolean")) {
              entries = entries.filter((entry) => entry.isLimited === true);
            }

            const matches = entries.filter(
              (entry) =>
                entry &&
                typeof entry === "object" &&
                getItemId(entry) === requestedItemId
            );

            if (matches.length > 0) {
              let userCopies = 0;
              const serials: number[] = [];

              for (const match of matches) {
                const details = getCopies(match);
                userCopies += details.copies;
                serials.push(...details.serials);
              }

              if (userCopies > 0) {
                let username: string | null = null;
                try {
                  const profile = await getJson(
                    `${UPSTREAM}/api/users/${userId}/profile`
                  );
                  const data =
                    profile?.profile ??
                    profile?.user ??
                    profile?.data?.profile ??
                    profile?.data?.user ??
                    profile?.data ??
                    profile;
                  const name =
                    data?.username ??
                    data?.userName ??
                    data?.name ??
                    profile?.username ??
                    profile?.userName;
                  if (typeof name === "string" && name.trim()) {
                    username = name.trim();
                  }
                } catch {
                  // Username is optional; inventory data remains authoritative.
                }

                const countedCopies = Math.min(userCopies, stock - copiesFound);
                owners.push({
                  userId,
                  username,
                  copies: countedCopies,
                  serials: [...new Set(serials)].slice(0, countedCopies),
                });
                copiesFound += countedCopies;
              }
            }

            scanned += 1;
            userId += 1;
          }

          return Response.json(
            {
              itemId: requestedItemId,
              stock,
              copiesFound,
              remaining: Math.max(0, stock - copiesFound),
              scanned,
              privateInventoriesSkipped,
              startUserId: 1,
              nextUserId: null,
              done: true,
              owners,
            },
            { headers: { "cache-control": "no-store" } }
          );
        } catch (error) {
          return Response.json(
            {
              error:
                error instanceof Error
                  ? error.message
                  : "Could not read the catalog item.",
              itemId: requestedItemId,
            },
            { status: 502 }
          );
        }
      },
    },
  },
});
