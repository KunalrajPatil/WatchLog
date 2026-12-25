<p align="center">
  <img src="./public/logo.svg" alt="WatchLog Film Reel Logo" width="76" height="76" />
</p>

# WatchLog — Private Cinema Diary & Friend Clubs

A deploy-ready, cinema-styled movie and TV series diary built with **Next.js (App Router, TypeScript)**, **Tailwind CSS v4**, **Drizzle ORM**, **libSQL / Turso**, and live **TMDB API** search.

## Features

- **Log Movies & TV Series (with Episodes):** Track status (`Watched`, `Watching`, `Watchlist`, `Dropped`), watch date, favorites, rewatches, and check off TV episodes individually or mark an entire season watched in one click.
- **10-Point Rating & Spoiler-Safe Reviews:** Rate from `0.5` to `10.0` with half-point precision and write reviews with optional spoiler blur toggles.
- **Live Movie & Series API Search (No Key Required):** Uses the free keyless **Cinemeta** API out of the box for live movie & TV search, posters, backdrops, directors, ratings, seasons, and full episode lists — plus optional **OMDb** (`OMDB_API_KEY`) and **TMDB** (`TMDB_API_KEY`) support if you ever want to plug them in.
- **Real Accounts & Secure Sessions:** Email/password registration and login using Node's `crypto.scryptSync` salted password hashing, `timingSafeEqual`, and SHA-256-hashed HTTP-only DB sessions.
- **Friend Clubs & Shared Watch Log:** Create private groups, share an 8-character invite code (demo group: `REEL2026`), compare everyone's ratings/reviews on any movie page, and browse a combined club feed with member filters.
- **Spotify-Style Year in Cinema Wrapped (AI-Ready):** Generates an interactive 6-slide annual reel from your real database logs (personal or entire friend group!). Includes a clean LLM integration slot in `src/lib/ai/wrapped-generator.ts` ready for Gemini, OpenAI, or Anthropic.

## Quick Local Setup

```bash
npm install
cp .env.example .env.local
npm run db:seed
npm run dev
```

Open `http://localhost:3000`.

### Demo Accounts (password: `cinema123`)

- `maya@watchlog.demo` (`@mayachen`)
- `arjun@watchlog.demo` (`@arjunrao`)
- `elena@watchlog.demo` (`@elenavance`)
- Pre-seeded Friend Club: **Midnight Screening Club** — invite code `REEL2026`

## Movie & Series Search APIs (Works With Zero Keys)

WatchLog automatically selects the best available provider:

1. **Cinemeta (Default — 100% Free, No API Key Required):** Works immediately with no signup for movies, TV shows, popular/trending feeds, high-res posters (`images.metahub.space`), backdrops, IMDb ratings, and complete seasons/episodes.
2. **OMDb API (Optional Free Key):** Get an instant key emailed from [omdbapi.com/apikey.aspx](https://www.omdbapi.com/apikey.aspx) (1,000 req/day) and set `OMDB_API_KEY` in `.env.local`.
3. **TMDB API (Optional):** If you deploy to Vercel/Railway (where TMDB isn't ISP-blocked), set `TMDB_API_KEY` (v3 key or v4 Bearer token) to use TMDB instead.

## Deploying for Your Friends (\$0 — No Credit Card Required)

WatchLog runs completely free using:
- **GitHub Free** (code hosting)
- **Turso Starter (Free)** — 5 GB storage, 500M reads/mo, 10M writes/mo, no card required
- **Vercel Hobby (Free)** — 100 GB bandwidth/mo, HTTPS `*.vercel.app` link, no card required
- **Cinemeta** — free movie, TV series, poster, and episode API (no key required)

### 1. Create Your Free Turso Database
1. Sign in at [turso.tech](https://turso.tech) with GitHub (no credit card).
2. Click **Create Database**, name it `watchlog`, and pick a nearby region (e.g. Mumbai / Singapore).
3. Copy the **Database URL** (`libsql://...`) and click **Create Token** to copy the **Auth Token**.

### 2. Push WatchLog to GitHub
Create a new empty repository on [github.com/new](https://github.com/new) named `watchlog`, then run:
```powershell
git remote add origin https://github.com/<your-username>/watchlog.git
git push -u origin main
```

### 3. Deploy on Vercel
1. Sign in at [vercel.com](https://vercel.com) with GitHub (Hobby plan — no credit card).
2. Click **Add New → Project**, import your `watchlog` repo.
3. Add these **Environment Variables** before clicking **Deploy**:
   - `DATABASE_URL` = your `libsql://...` Turso URL
   - `DATABASE_AUTH_TOKEN` = your Turso auth token
   - `SESSION_SECRET` = generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
   - `AI_PROVIDER` = `rules-preview`
   - *(Optional)* `OMDB_API_KEY` or `TMDB_API_KEY`
4. Click **Deploy**, then open `https://<your-app>.vercel.app/api/health` — it should return `{"status":"ok","db":"connected"}` (this also auto-creates all tables!).

### 4. (Optional) Seed Demo Accounts & Sample Club Into Turso
From PowerShell inside this folder:
```powershell
$env:DATABASE_URL="libsql://your-db-url.turso.io"
$env:DATABASE_AUTH_TOKEN="your-turso-token"
npm.cmd run db:seed
```

## Plugging In an LLM for Annual Wrapped

Open [`src/lib/ai/wrapped-generator.ts`](./src/lib/ai/wrapped-generator.ts):

- `computeWrappedStats()` already aggregates movies, TV series, episodes, watch hours, average rating, top genres, top directors, monthly rhythm, peak month, top 5 titles, and review excerpts.
- `buildWrappedPromptPayload()` formats the exact structured JSON prompt sent to the model.
- Implement your chosen provider (`GEMINI_API_KEY`, `OPENAI_API_KEY`, or `ANTHROPIC_API_KEY`) inside `generateNarrative()` to return a `WrappedNarrative` JSON object. Zero schema or UI changes required!

## Scripts

- `npm run dev` — Start local dev server
- `npm run build` — Production build
- `npm run start` — Run production server
- `npm run typecheck` — TypeScript check (`tsc --noEmit`)
- `npm run db:seed` — Create tables & seed demo accounts, catalog, club, and 2026 logs
- `npm run db:push` — Push Drizzle schema to `DATABASE_URL`
