import { createFileRoute } from "@tanstack/react-router";

const UPSTREAM = "https://www.rodix.lol";

type InventoryEntry = Record<string, any>;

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
