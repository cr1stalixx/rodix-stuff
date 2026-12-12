# Rodix RAP Leaderboard

A public, Rolimons-style RAP leaderboard for [rodix.lol](https://rodix.lol). Static frontend only — no backend or accounts.

## Data

The leaderboard iframe fetches `public/leaderboard.json` directly from this repository whenever it loads, so data updates do not require rebuilding or redeploying the hosted app. Avatar images are loaded from `public/avatars/` in this repository.

## Updating the data

`scan.mjs` fetches Rodix data from:

- `/api/users/{id}/inventory` for limited items and RAP.
- `/api/users/{id}/profile` for avatar URLs.

It scans user IDs 2–1200, saves avatar images under `avatars/`, and writes the generated data to `public/leaderboard.json`. GitHub Actions runs every 30 minutes and can also be started manually from the Actions tab. The workflow commits the published JSON and avatar files. Set the repository secret `RODIX_COOKIE` if the Rodix API requires an authenticated session.

The workflow also runs when `scan.mjs` or the workflow itself changes. Its push path filter excludes generated data commits, preventing an update loop.

## Development & deploy

```sh
bun install
bun run dev
bun run build
```

Deploy the built site from the project root using Lovable or another static host.
