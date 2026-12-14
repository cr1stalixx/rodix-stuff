import { writeFile, readFile, mkdir, readdir, unlink, access } from 'node:fs/promises';

const BASE = process.env.RODIX_BASE || 'https://www.rodix.lol';
const FIRST_ID = 1, LAST_ID = 1550, WORKERS = 5, DELAY_MS = 100;
const COOKIE = process.env.RODIX_COOKIE || '';

const sleep = ms => new Promise(r => setTimeout(r, ms));
let pauseUntil = 0, next = FIRST_ID, done = 0, failed = 0, rateHits = 0;
const results = [];

// GET a path with a timeout and rate-limit (429) handling; returns the Response or null
async function fetchRes(path) {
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
      if (res.status >= 500) { await sleep(1000 * (attempt + 1)); continue; }
      return res.ok ? res : null;
    } catch {
      await sleep(1000);
    }
  }
  return null;
}

async function fetchJson(path) {
  const res = await fetchRes(path);
  try { return res ? await res.json() : null; } catch { return null; }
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
    value: items.reduce((t, i) => t + (i.value ?? 0) * copies(i), 0),
    items: items.map(i => ({
      // Keep the catalog identifiers: the profile uses these to resolve Rodix thumbnails.
      id: i.id ?? i.itemId ?? i.assetId ?? i.catalogItemId ?? null,
      itemId: i.itemId ?? null,
      assetId: i.assetId ?? null,
      catalogItemId: i.catalogItemId ?? null,
      name: String(i.name ?? i.itemName ?? 'Unknown item'),
      image: i.image ?? i.thumbnail ?? i.imageUrl ?? null,
      rap: i.rap ?? i.recentAveragePrice ?? 0,
      value: i.value ?? 0,
      isLimited: i.isLimited ?? true,
      copies: copies(i),
      serials: (i.serialNumbers ?? i.serials ?? []).map(n =>
        typeof n === 'object' ? (n.serialNumber ?? n.serial ?? n.number) : n
      ).filter(n => n !== undefined && n !== null),
    })),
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
if (users.length < 50) throw new Error(`Bad scan: only ${users.length} users, ${failed} failed`);

// Keep a persistent, per-player timeline. Only write a new point when a tracked
// stat changes, so unchanged scans do not create duplicate history entries.
const HISTORY_LIMIT = 10000;
const snapshotAt = Date.now();
await mkdir('public/history', { recursive: true });
for (const user of users) {
  const historyPath = `public/history/${user.id}.json`;
  let points = [];
  try {
    const saved = JSON.parse(await readFile(historyPath, 'utf8'));
    points = Array.isArray(saved) ? saved : (Array.isArray(saved.points) ? saved.points : []);
  } catch {}
  const point = {
    time: snapshotAt,
    value: Math.round(user.value || 0),
    rap: Math.round(user.rap || 0),
    collectibles: Math.round(user.limiteds || 0),
  };
  const last = points.at(-1);
  if (!last || Number(last.value) !== point.value || Number(last.rap) !== point.rap || Number(last.collectibles) !== point.collectibles) {
    points.push(point);
    if (points.length > HISTORY_LIMIT) points = points.slice(-HISTORY_LIMIT);
    await writeFile(historyPath, JSON.stringify({
      userId: user.id,
      updatedAt: new Date(snapshotAt).toISOString(),
      points,
    }));
  }
}

// Download avatars into public/avatars so the site serves them from its own origin.
await mkdir('avatars', { recursive: true });
const exists = f => access(f).then(() => true, () => false);
const used = new Set();
const have = new Map(); // avatar path -> file name (or null if the download failed)

async function getAvatar(path) {
  const m = path.match(/\/avatar-images\/([0-9a-f]+)\//i);
  if (!m) return null;
  const file = `${m[1]}.png`;
  if (!(await exists(`avatars/${file}`))) {
    const res = await fetchRes(path);
    if (!res) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 100) return null;
    await writeFile(`avatars/${file}`, buf);
  }
  return file;
}

const prev = new Map(await readFile('public/leaderboard.json', 'utf8')
  .then(s => JSON.parse(s).users.map(u => [u.id, u.avatarUrl]))
  .catch(() => []));

let queue = [...users], found = 0;
await Promise.all(Array.from({ length: WORKERS }, async () => {
  while (queue.length) {
    const u = queue.shift();
    const p = await fetchJson(`/api/users/${u.id}/profile`);
    const path = p?.profile?.avatarUrl ?? p?.profile?.avatarPreviewUrl;
    let file = null;
    if (typeof path === 'string' && path) {
      if (!have.has(path)) have.set(path, getAvatar(path));
      file = await have.get(path);
    }
    if (!file) {
      console.log(`No avatar for ${u.id} ${u.name}:`, p ? path ?? 'no avatarUrl field' : 'profile request failed');
      // keep the old one if something failed
      if (!p || path) file = prev.get(u.id)?.split('/').pop();
    }
    if (file && await exists(`avatars/${file}`)) {
      u.avatarUrl = `/avatars/${file}`;
      used.add(file);
      found++;
    }
    await sleep(DELAY_MS);
  }
}));
// remove avatar files nobody uses any more
for (const f of await readdir('avatars')) if (!used.has(f)) await unlink(`avatars/${f}`);
console.log(`Avatars saved for ${found}/${users.length} users (${used.size} unique images)`);

// one inventory file per player for the profile page
await mkdir('public/inventories', { recursive: true });
for (const u of users) {
  await writeFile(`public/inventories/${u.id}.json`, JSON.stringify(u.items));
  delete u.items;
}
await writeFile('public/leaderboard.json', JSON.stringify({ updated: new Date().toISOString(), users }, null, 2));
console.log(`Wrote ${users.length} users to public/leaderboard.json`);
