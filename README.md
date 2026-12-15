# kojo

**Explore more. Decide together.**

Kojo helps a group of friends find a real place in their city and agree on where to go. One person starts an adventure and shares a link or a six-letter code. Everyone answers a few quick questions, Kojo shortlists ten real places nearby, each person swipes privately, and the place with the most likes wins.

## Features

- **Explore** real cafés, restaurants, parks, museums, games and more on a live map, with filters for category, distance, "open now" and photos.
- **Adventures** for groups: join with a nickname, no account needed.
- **Questionnaire** about interests, budget, distance, mood and needs (dietary and accessibility needs are treated as hard rules).
- **Ten real places**, each with a one-line reason tied to what the group said.
- **Private swipe voting**, a live "who's done" view, a winner reveal with directions, and a tie-breaker round when needed.
- **Saved places** and a list of your adventures.
- **Cities:** Tehran and Shiraz.

All places come from OpenStreetMap. Opening hours, websites and photos are shown only when they are actually on record; nothing is made up.

## Tech

- Next.js (App Router), React, TypeScript, Tailwind CSS
- SQLite via libSQL: a local file in development, [Turso](https://turso.tech) in production
- OpenStreetMap data via Overpass and Nominatim, maps with Leaflet, photos from Wikimedia Commons
- Optional AI ranking and explanations with the Anthropic API; without a key Kojo uses its built-in scorer

## Getting started

Requires **Node.js 20 or newer**.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

### Optional: AI recommendations

Copy `.env.example` to `.env.local` and add your key:

```
ANTHROPIC_API_KEY=your-key-here
```

Keep this file private; it is ignored by git.

## Deploy (Vercel + Turso, free plans)

1. Create a Turso database and a token:
   ```
   turso db create kojo
   turso db show kojo --url
   turso db tokens create kojo
   ```
2. Import this repository in Vercel.
3. Add environment variables in the Vercel project: `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, and optionally `ANTHROPIC_API_KEY`.
4. Deploy. Kojo creates its tables on the first request.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server on port 3000 |
| `npm run build` | Build for production |
| `npm start` | Run the production build |
| `npm test` | Run the unit tests |

## Data

Without Turso settings, the database is created automatically at `data/kojo.db` and is not committed. Map and place data © OpenStreetMap contributors. Photos via Wikimedia Commons, credited on each place.
