import { writeFile } from 'node:fs/promises';

const BASE = process.env.RODIX_BASE || 'https://www.rodix.lol';
const FIRST_ID = 2, LAST_ID = 1200, WORKERS = 5, DELAY_MS = 100;
const COOKIE = process.env.RODIX_COOKIE || '';

const sleep = ms => new Promise(r => setTimeout(r, ms));
let pauseUntil = 0, next = FIRST_ID, done = 0, failed = 0, rateHits = 0;
const results = [];

// GET a JSON endpoint with a timeout and rate-limit (429) handling
async function fetchJson(path) {
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      while (Date.now() < pauseUntil) await sleep(pauseUntil - Date.now());
      const res = await fetch(`${BASE}${path}`, {
        headers: COOKIE ? { cookie: COOKIE } : {},
        signal: AbortSignal.timeout(15000),
      });
      if (res.status === 429) {
        rateHits++;
        const ra = Number(res.headers.get('Retry-After'));
        const wait = Math.min(ra ? ra * 1000 : 2000 * (attempt + 1), 30000);
        pauseUntil = Math.max(pauseUntil, Date.now() + wait);
        continue;
      }
      if (!res.ok) return null;
      return await res.json();
    } catch {
      await sleep(1000);
    }
  }
  return null;
}

async function scanUser(id) {
  const data = await fetchJson(`/api/users/${id}/inventory`);
  if (!data) return null;
  const items = (data.items ?? []).filter(i => i.isLimited);
  const copies = i => i.serialNumbers?.length || 1;
  return {
    id,
    name: data.username ?? data.userName ?? data.user?.username ?? data.user?.name ?? data.name ?? `User ${id}`,
    limiteds: items.length,
    copies: items.reduce((t, i) => t + copies(i), 0),
    rap: items.reduce((t, i) => t + (i.rap ?? 0) * copies(i), 0),
  };
}

async function worker() {
  while (next <= LAST_ID) {
    const r = await scanUser(next++);
    if (r) results.push(r); else failed++;
    done++;
    if (done % 50 === 0) console.log(`${done}/${LAST_ID - FIRST_ID + 1} scanned, ${failed} skipped, ${rateHits} rate limits`);
    await sleep(DELAY_MS);
  }
}

await Promise.all(Array.from({ length: WORKERS }, worker));

const users = results.filter(r => r.rap > 0).sort((a, b) => b.rap - a.rap);

// Look up each ranked user's avatar (only the ~100 users who made the list)
let queue = [...users], found = 0;
await Promise.all(Array.from({ length: WORKERS }, async () => {
  while (queue.length) {
    const u = queue.shift();
    const p = await fetchJson(`/api/users/${u.id}/profile`);
    const url = p?.profile?.avatarUrl ?? p?.avatarUrl ?? p?.user?.avatarUrl;
    if (typeof url === 'string' && url) { u.avatarUrl = url; found++; }
    await sleep(DELAY_MS);
  }
}));
console.log(`Avatars found for ${found}/${users.length} users`);

await writeFile('leaderboard.json', JSON.stringify({ updated: new Date().toISOString(), users }, null, 2));
console.log(`Wrote ${users.length} users`);
