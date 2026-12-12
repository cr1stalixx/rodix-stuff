import { useCallback, useEffect, useMemo, useState } from "react";

export interface LeaderboardUser {
  id: number;
  name: string;
  limiteds: number;
  copies: number;
  rap: number;
  avatarUrl?: string | undefined;
}

export interface RankedUser extends LeaderboardUser {
  rank: number;
}

export type SortKey = "rank" | "name" | "limiteds" | "copies" | "rap";
export type SortDir = "asc" | "desc";

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; updated: string; users: LeaderboardUser[] };

// The updater (scan.mjs via GitHub Actions) writes into the repo's public/ folder,
// so the live file and its avatars are read from there, not from the site's own copy.
const LIVE_BASE = "https://raw.githubusercontent.com/cr1stalixx/rodix-stuff/main/public";

/** Site-relative avatar paths ("/avatars/x.png") are served from the live repo too. */
export function resolveAvatar(value: unknown): string | undefined {
  if (typeof value !== "string" || !value) return undefined;
  return value.startsWith("/") ? `${LIVE_BASE}${value}` : value;
}

function parse(data: unknown): { updated: string; users: LeaderboardUser[] } {
  if (!data || typeof data !== "object") throw new Error("Invalid data format");
  const d = data as { updated?: unknown; users?: unknown };
  if (!Array.isArray(d.users)) throw new Error("Missing users array");
  const users = d.users
    .filter((u): u is Record<string, unknown> => !!u && typeof u === "object")
    .map((u) => ({
      id: Number(u["id"]) || 0,
      name: String(u["name"] ?? ""),
      limiteds: Number(u["limiteds"]) || 0,
      copies: Number(u["copies"]) || 0,
      rap: Number(u["rap"]) || 0,
      avatarUrl: resolveAvatar(u["avatarUrl"]),
    }));
  return { updated: typeof d.updated === "string" ? d.updated : "", users };
}

/** Sorts users by RAP descending and assigns global rank from that order. */
export function rankUsers(users: LeaderboardUser[]): RankedUser[] {
  return [...users]
    .sort((a, b) => b.rap - a.rap || a.id - b.id)
    .map((u, i) => ({ ...u, rank: i + 1 }));
}

export function filterUsers(users: RankedUser[], query: string): RankedUser[] {
  const q = query.trim().toLowerCase().replace(/^#/, "");
  if (!q) return users;
  return users.filter((u) => u.name.toLowerCase().includes(q) || String(u.id).includes(q));
}

export function sortUsers(users: RankedUser[], key: SortKey, dir: SortDir): RankedUser[] {
  const m = dir === "asc" ? 1 : -1;
  return [...users].sort((a, b) => {
    let c: number;
    if (key === "name") c = a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
    else if (key === "rank") c = b.rank - a.rank; // "desc" = best rank first
    else c = a[key] - b[key];
    return c * m || a.rank - b.rank;
  });
}

export function useLeaderboard() {
  const [state, setState] = useState<State>({ status: "loading" });

  const load = useCallback(async () => {
    setState({ status: "loading" });
    try {
      const res = await fetch(`${LIVE_BASE}/leaderboard.json?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`Request failed with status ${res.status}`);
      const json: unknown = await res.json().catch(() => {
        throw new Error("The data file is not valid JSON");
      });
      setState({ status: "ready", ...parse(json) });
    } catch (e) {
      setState({ status: "error", message: e instanceof Error ? e.message : "Unknown error" });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const ranked = useMemo(
    () => (state.status === "ready" ? rankUsers(state.users) : []),
    [state],
  );

  const stats = useMemo(
    () => ({
      count: ranked.length,
      totalRap: ranked.reduce((s, u) => s + u.rap, 0),
      totalCopies: ranked.reduce((s, u) => s + u.copies, 0),
      top: ranked[0],
    }),
    [ranked],
  );

  return {
    status: state.status,
    error: state.status === "error" ? state.message : null,
    updated: state.status === "ready" ? state.updated : null,
    ranked,
    stats,
    reload: load,
  };
}
