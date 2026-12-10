# Rodix RAP Leaderboard

A public, Rolimons-style RAP leaderboard for [rodix.lol](https://rodix.lol). Static frontend only — no backend, no accounts.

## Data

All data comes from `public/leaderboard.json`, fetched by the browser on every page load (with a cache-busting `?t=` param):

```json
{
  "updated": "2026-12-10T18:19:17.885Z",
  "users": [{ "id": 1, "name": "Rodix", "limiteds": 46, "copies": 67, "rap": 19037 }]
}
```

Users are sorted by `rap` descending in the browser; rank is computed from that order.

## Updating the data

1. Export a new file with the same shape.
2. Replace `public/leaderboard.json` with it (set `updated` to the export time).
3. Commit and push / republish. No code changes needed.

## Development & deploy

```sh
bun install
bun run dev     # local dev server
bun run build   # production build
```

Deploy by publishing from Lovable (or any host that serves the build output).
