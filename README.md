# Standup Bot

> Your standup, written automatically from what you actually did.

![Standup Bot Demo](./docs/screenshot.png)

## What it does

Every developer writes the same standup every morning. You open GitHub, check what you committed yesterday, open Jira or Linear to see what tickets you moved, then try to turn it into three coherent sentences before the call starts. Standup Bot does all of that in one click.

- Connects to your GitHub and pulls commits from the last 24 hours
- Connects to Linear or Jira and pulls tickets you worked on
- Feeds your real activity to GPT-4o
- Writes a clean, professional standup in your tone
- One click to copy and paste straight into Slack
- Learns your writing style the more you use it

Not a template filler. An actual automation that reads what you did and writes it for you.

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18, Framer Motion, Vite |
| Backend | Node.js, Express |
| AI | OpenAI GPT-4o |
| Integrations | GitHub REST API, Linear GraphQL API, Jira REST API |
| Auth | Personal access / API tokens (GitHub, Linear, Jira) |
| Storage | PostgreSQL (via Prisma) — saves standup history |
| Styling | CSS Modules |
| Deploy | Vercel (frontend) + Railway (backend + DB) |

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL database (local or Supabase free tier)
- OpenAI API key
- GitHub Personal Access Token
- Linear API key or Jira API token (at least one required)

### Setup

```bash
# Backend
cd backend
npm install
cp .env.example .env            # Add your API keys
npx prisma migrate dev          # Set up database
npm run dev                     # Runs on port 3001

# Frontend (new terminal)
cd frontend
npm install
npm run dev                     # Runs on port 5173
```

In development the frontend proxies `/api` to `http://localhost:3001`, so no
CORS configuration is needed locally. For production, set `VITE_API_BASE` on the
frontend to your backend origin and `CORS_ORIGIN` on the backend to your
frontend origin.

You need at least GitHub **or** one of Linear / Jira connected. The more sources
connected, the better the output.

## API Reference

### `GET /api/health`
Returns `{ status, integrations }` so the frontend knows which sources are configured.

### `GET /api/activity`
Fetches raw, unified activity from all connected sources for the last 24 hours.

### `POST /api/standup/generate`
Generates a standup from current activity and saves it to history.

**Request**
```json
{ "tone": "professional", "includeToday": true, "todayPlan": "Finish the rate limiter PR" }
```

### `GET /api/history`
Returns past standups, newest first.

### `DELETE /api/history/:id` · `DELETE /api/history`
Delete one standup, or clear all history.

## How It Works

1. **Activity fetch** — On generate, the backend pulls activity from every
   connected source in parallel (`lib/activity.js`). Each source degrades
   independently: a Linear timeout never blocks GitHub. Results are normalised
   and deduplicated into one timeline.
2. **AI generation** — The unified activity, your tone, and your last few
   standups (for style matching) go to GPT-4o, which returns structured JSON
   (`yesterday` / `today` / `blockers`).
3. **History** — Every standup is saved to Postgres. Over time the model gets
   better at matching your exact voice by referencing past standups.

## Tone Options

| Tone | Style |
|------|-------|
| Professional | Clean, complete sentences |
| Casual | First person, relaxed |
| Bullet | Short, scannable bullets |

## Edge Cases Handled

- GitHub returns no commits → standup still generates from Linear / Jira alone
- Noise commits (`wip`, `fix`) are filtered out — only meaningful commits count
- Linear / Jira timeouts are handled independently — one failing never blocks the other
- All sources empty → clear message instead of a blank or hallucinated standup
- Duplicate activity across sources is deduplicated before the AI sees it
- GitHub rate limits are checked via the `rate_limit` endpoint before each run
- The "today" field is optional — the standup generates cleanly without it

## Deployment

### Frontend (Vercel)
```bash
cd frontend && npm run build
vercel deploy
```

### Backend + Database (Railway)
Connect your repo, add a PostgreSQL plugin, set all environment variables, then:
```bash
npx prisma migrate deploy
```

## Project Structure

```
standup-bot/
├── frontend/   # React 18 + Vite + Framer Motion
└── backend/    # Express + Prisma + OpenAI
```

## License

MIT
