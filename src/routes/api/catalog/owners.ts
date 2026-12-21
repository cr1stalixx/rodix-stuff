import { createFileRoute } from "@tanstack/react-router";

const UPSTREAM = "https://www.rodix.lol";
const DEFAULT_BATCH_SIZE = 30;
const MAX_BATCH_SIZE = 75;

type InventoryEntry = Record<string, any>;

function inventoryItems(payload: any): InventoryEntry[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.inventory)) return payload.inventory;
  if (Array.isArray(payload?.data?.items)) return payload.data.items;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function itemId(entry: InventoryEntry): number {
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

function copyCount(entry: InventoryEntry): { copies: number; serials: number[] } {
  const serialSource = Array.isArray(entry.serialNumbers)
    ? entry.serialNumbers
    : Array.isArray(entry.serials)
      ? entry.serials
      : Array.isArray(entry.collectibleItemInstances)
        ? entry.collectibleItemInstances
        : Array.isArray(entry.instances)
          ? entry.instances
          : null;

  const fallbackSerial =
    entry.serialNumber ??
    entry.serial ??
    entry.serial_number ??
    entry.item?.serialNumber ??
    entry.item?.serial ??
    null;

  const rawSerials = serialSource ?? [fallbackSerial];
  const serials = rawSerials
    .map((serial: any) =>
      serial && typeof serial === "object"
        ? serial.serialNumber ??
          serial.serial ??
          serial.number ??
          serial.collectibleItemSerialNumber
        : serial
    )
    .filter((serial: any) => serial !== null && serial !== undefined && Number.isFinite(Number(serial)))
    .map(Number);

  const copies = Math.max(
    1,
    serials.length || Number(entry.copies) || Number(entry.quantity) || 1
  );
  return { copies, serials };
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
    throw error;
  }
  const type = response.headers.get("content-type") ?? "";
  if (!type.includes("json")) throw new Error("Upstream returned a non-JSON response");
  return response.json();
}

export const Route = createFileRoute("/api/catalog/owners")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const itemIdParam = Number(url.searchParams.get("id"));
        const startUserId = Number(url.searchParams.get("nextUserId") ?? 1);
        const previousCopiesFound = Number(url.searchParams.get("copiesFound") ?? 0);
        const requestedBatch = Number(url.searchParams.get("batchSize") ?? DEFAULT_BATCH_SIZE);

        if (!Number.isSafeInteger(itemIdParam) || itemIdParam <= 0) {
          return Response.json({ error: "A valid item id is required." }, { status: 400 });
        }
        if (!Number.isSafeInteger(startUserId) || startUserId <= 0) {
          return Response.json({ error: "nextUserId must be a positive integer." }, { status: 400 });
        }
        if (!Number.isSafeInteger(previousCopiesFound) || previousCopiesFound < 0) {
          return Response.json({ error: "copiesFound must be a non-negative integer." }, { status: 400 });
        }

        const batchSize = Number.isFinite(requestedBatch)
          ? Math.min(MAX_BATCH_SIZE, Math.max(1, Math.floor(requestedBatch)))
          : DEFAULT_BATCH_SIZE;

        try {
          const itemPayload = await getJson(
            `${UPSTREAM}/api/catalog/items/${itemIdParam}`
          );
          const catalogItem =
            itemPayload?.item ?? itemPayload?.data?.item ?? itemPayload?.data ?? itemPayload;
          const stock = Number(catalogItem?.totalQuantity);

          if (!Number.isFinite(stock) || stock < 0) {
            return Response.json(
              { error: "The catalog response did not contain a valid totalQuantity.", itemId: itemIdParam },
              { status: 502 }
            );
          }

          if (stock === 0 || previousCopiesFound >= stock) {
            return Response.json({
              itemId: itemIdParam,
              stock,
              copiesFound: Math.min(previousCopiesFound, stock),
              remaining: Math.max(0, stock - previousCopiesFound),
              scanned: 0,
              nextUserId: null,
              done: true,
              owners: [],
            }, { headers: { "cache-control": "no-store" } });
          }

          const owners: Array<{
            userId: number;
            username: string | null;
            copies: number;
            serials: number[];
          }> = [];
          let copiesFound = previousCopiesFound;
          let scanned = 0;
          let nextUserId = startUserId;

          while (scanned < batchSize && copiesFound < stock) {
            const currentUserId = nextUserId;
            let payload: any;

            try {
              payload = await getJson(
                `${UPSTREAM}/api/users/${currentUserId}/inventory`
              );
            } catch (error) {
              const status = (error as any)?.status;
              if (status === 404) {
                scanned += 1;
                nextUserId += 1;
                continue;
              }
              return Response.json(
                {
                  error: "Could not fetch a live inventory; retry from the returned nextUserId.",
                  itemId: itemIdParam,
                  stock,
                  copiesFound,
                  scanned,
                  nextUserId: currentUserId,
                  retryable: true,
                  owners,
                },
                { status: 502 }
              );
            }

            let entries = inventoryItems(payload);
            if (entries.some((entry) => typeof entry?.isLimited === "boolean")) {
              entries = entries.filter((entry) => entry.isLimited === true);
            }
            const matches = entries.filter(
              (entry) => entry && typeof entry === "object" && itemId(entry) === itemIdParam
            );

            if (matches.length) {
              let userCopies = 0;
              const serials: number[] = [];
              for (const match of matches) {
                const details = copyCount(match);
                userCopies += details.copies;
                serials.push(...details.serials);
              }

              if (userCopies > 0) {
                let username: string | null = null;
                try {
                  const profile = await getJson(
                    `${UPSTREAM}/api/users/${currentUserId}/profile`
                  );
                  const data =
                    profile?.profile ??
                    profile?.user ??
                    profile?.data?.profile ??
                    profile?.data?.user ??
                    profile?.data ??
                    profile;
                  const name =
                    data?.username ?? data?.userName ?? data?.name ??
                    profile?.username ?? profile?.userName;
                  if (typeof name === "string" && name.trim()) username = name.trim();
                } catch {
                  // The live inventory is authoritative; username is optional.
                }

                owners.push({
                  userId: currentUserId,
                  username,
                  copies: userCopies,
                  serials: [...new Set(serials)],
                });
                copiesFound += userCopies;
              }
            }

            scanned += 1;
            nextUserId += 1;
          }

          const done = copiesFound >= stock;
          return Response.json({
            itemId: itemIdParam,
            stock,
            copiesFound,
            copiesFoundThisBatch: copiesFound - previousCopiesFound,
            remaining: Math.max(0, stock - copiesFound),
            scanned,
            startUserId,
            nextUserId: done ? null : nextUserId,
            done,
            owners,
          }, {
            headers: { "cache-control": "no-store" },
          });
        } catch (error) {
          return Response.json(
            {
              error: error instanceof Error ? error.message : "Could not read the catalog item.",
              itemId: itemIdParam,
            },
            { status: 502 }
          );
        }
      },
    },
  },
});