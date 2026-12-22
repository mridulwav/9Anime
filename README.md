# 9Anime

A React and Vite anime catalog backed by Fastify, Supabase and Python import workers. The homepage combines a spotlight, current picks, recent arrivals, a score chart, genre links and viewing history. Search, language preferences, a per-device watchlist and the last opened episode work without signing up.

## Run locally

Use Node 24, npm, Python 3.12 or newer and uv. Install the locked dependencies even if an old dependency directory is already present.

From the repository root, create a private `.env` with the following settings.

```dotenv
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_PUBLISHABLE_KEY=your-public-key
FRONTEND_URL=http://localhost:5173,http://127.0.0.1:5173
PORT=3000
```

Start the API and frontend in separate terminals.

```sh
npm ci
npm run dev
```

```sh
cd frontend
npm ci
npm run dev
```

Open [the development site](http://localhost:5173). The frontend reads `VITE_API_BASE_URL` from the development or production environment. The production default is the existing Render API. Never put worker secrets into a Vite variable.

## Existing database

The project uses the existing Supabase tables, foreign keys and the `get_random_anime` and `get_anime_genres` RPCs. The file `db/DBscheme.sql` documents the current schema. It is a reference snapshot and does not provision a fresh database. No schema changes are required for the redesign.

The API needs read access to the catalog, related episodes and sources, rankings, topics, community posts, news and news tags. Ratings and thread creation need the corresponding insert and select permissions. Keep row-level policies restrictive. The guest ID and nickname come from the browser and are display identifiers only. Posts are public. The in-process posting cooldown uses the request IP. Behind a proxy, configure trusted proxy hops for your actual host and use a shared limiter for multi-instance deployments. Keep elevated keys in the worker environment.

## Checks

```sh
npm run build && npm test
(cd frontend && npm run lint && npm test && SEO_OFFLINE=1 npm run build)
(cd workers && uv sync --locked && uv run --no-sync ruff check . && uv run --no-sync python -m pytest -q)
```

The tests use mocked database and provider responses. The offline frontend command checks the build without calling production. Use the full catalog build for deployment.

## Deploy

1. Deploy the API from the repository root with `npm ci && npm run build` and `npm start`. Set `FRONTEND_URL` to the exact production origin, without a trailing slash. Verify `/health` and `/api/catalog?limit=1` before building the website.
2. In `frontend`, run `npm ci && SEO_REQUIRED=1 npm run build` with the production API reachable. Serve the contents of `frontend/dist`. Keep pre-rendered directory indexes ahead of any catch-all rewrite. See [SEO.md](SEO.md).
3. Check direct title, genre, studio, news and player links on the host. Test an actual authorized embed, audio switching, guest posting and rating permissions in staging. Only HTTPS embeds are offered. A third-party player controls playback and may reject framing. Resume remembers an episode, without attempting to read a cross-origin playhead.
4. Rebuild the frontend after catalog imports for fresh static pages and sitemaps. React refreshes the snapshot when a visitor opens a page. Worker schedules alone do not deploy the frontend.

## Workers

From `workers`, run `uv sync --locked`. Supply `SUPABASE_URL`, `SUPABASE_SECRET_KEY` and `ANIKOTO_BASE_URL` in the worker environment. Set `ANIKOTO_SITE_URL` only if the authorized search origin changes. Set the same Supabase secrets for the scheduled GitHub workflows. Use only sources and content that you have permission to import and present.

| Command from workers | Behavior |
| --- | --- |
| `uv run python providers/anikoto.py` | Reads up to 500 pages starting at page 1. Use `START_PAGE` and `MAX_PAGES` to bound a run. |
| `uv run python providers/anikoto_search_scrapper.py` | Looks up a title interactively and imports up to two results. |
| `uv run python providers/automatic_popular_scrapper.py` | Matches popular titles by normalized name and rejects conflicting AniList IDs. |
| `uv run python providers/trending_now.py` | Refreshes the ranked AniList IDs used by discovery. |

Monday runs the full recent sync. The other days refresh the first three pages. Popular imports run weekly and the trending feed refreshes daily. Imports share a concurrency group. A repeated page or unresolved sync failure causes a failed run. Reads retry transient errors with bounded backoff. Rerunning the job fills episode gaps and missing language tracks. The ranking worker inserts a replacement batch before pruning older rows.

## Keyboard shortcuts

Press `/` or `Ctrl+K` to search, `?` for guest settings and `Esc` to dismiss a dialog. Type `neon` away from text fields for a hidden palette. Type `crt` to toggle scanlines. The profile menu restores the default color palette.
