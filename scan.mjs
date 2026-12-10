import { writeFile } from 'node:fs/promises';

const BASE = 'https://www.rodix.lol';
const FIRST_ID = 1, LAST_ID = 1200, WORKERS = 5, DELAY_MS = 100;
const COOKIE = process.env.RODIX_COOKIE || '';

const sleep = ms => new Promise(r => setTimeout(r, ms));
let pauseUntil = 0, next = FIRST_ID;
const results = [];

async function scanUser(id) {
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      while (Date.now() < pauseUntil) await sleep(pauseUntil - Date.now());
      const res = await fetch(`${BASE}/api/users/${id}/inventory`, {
        headers: COOKIE ? { cookie: COOKIE } : {},
      });
      if (res.status === 429) {
        const ra = Number(res.headers.get('Retry-After'));
        const wait = ra ? ra * 1000 : 2000 * (attempt + 1);
        pauseUntil = Math.max(pauseUntil, Date.now() + wait);
        continue;
      }
      if (!res.ok) return null;
      const data = await res.json();
      const items = (data.items ?? []).filter(i => i.isLimited);
      const copies = i => i.serialNumbers?.length || 1;
      return {
        id,
        name: data.username ?? data.userName ?? data.user?.username ?? data.user?.name ?? data.name ?? `User ${id}`,
        limiteds: items.length,
        copies: items.reduce((t, i) => t + copies(i), 0),
        rap: items.reduce((t, i) => t + (i.rap ?? 0) * copies(i), 0),
      };
    } catch {
      await sleep(1000);
    }
  }
  return null;
}

async function worker() {
  while (next <= LAST_ID) {
    const r = await scanUser(next++);
    if (r) results.push(r);
    await sleep(DELAY_MS);
  }
}

await Promise.all(Array.from({ length: WORKERS }, worker));

const users = results.filter(r => r.rap > 0).sort((a, b) => b.rap - a.rap);
await writeFile('leaderboard.json', JSON.stringify({ updated: new Date().toISOString(), users }, null, 2));
console.log(`Wrote ${users.length} users`);
