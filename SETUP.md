# NeuroClaw Studio — Setup Guide

## Prerequisites

| Tool | Version | Install |
|---|---|---|
| Node.js | ≥ 20 | https://nodejs.org |
| PostgreSQL | ≥ 14 | https://postgresql.org or Docker |
| npm | ≥ 9 | bundled with Node |
| Git | any | https://git-scm.com |

---

## Local Development (5 minutes)

### Step 1 — Install dependencies

```bash
cd neuroclaw-studio
npm install
```

### Step 2 — Configure environment

```bash
cp .env.example .env.local
```

Open `.env.local` and fill in:

```env
# PostgreSQL — use local Docker instance below, or Neon/Supabase free tier
DATABASE_URL="postgresql://neuroclaw:neuroclaw@localhost:5432/neuroclaw?schema=public"

# Generate a secret: openssl rand -base64 32
NEXTAUTH_SECRET="paste-your-generated-secret-here"

# Your app URL
NEXTAUTH_URL="http://localhost:3000"

# Anthropic API key — get one at console.anthropic.com
ANTHROPIC_API_KEY="sk-ant-api03-..."
```

### Step 3 — Start PostgreSQL (Docker)

```bash
docker run -d \
  --name neuroclaw_db \
  -e POSTGRES_USER=neuroclaw \
  -e POSTGRES_PASSWORD=neuroclaw \
  -e POSTGRES_DB=neuroclaw \
  -p 5432:5432 \
  postgres:16-alpine
```

Or if you already have Postgres running locally, just create the database:
```bash
createdb neuroclaw
```

### Step 4 — Run migrations and seed

```bash
# Apply schema
npx prisma migrate dev --name init

# Seed demo data (user + rules + sample swarm)
npx prisma db seed
```

### Step 5 — Start the development server

```bash
npm run dev
```

Open **http://localhost:3000**

**Demo login:**
- Email: `demo@neuroclaw.io`
- Password: `demo1234`

---

## Production Deployment

### Option A — Vercel + Neon (recommended, free tier available)

1. Create a free Neon database at https://neon.tech
2. Copy the connection string into `DATABASE_URL`
3. Push to GitHub, import the repo in Vercel
4. Add environment variables in the Vercel dashboard:
   - `DATABASE_URL`
   - `NEXTAUTH_SECRET` (run `openssl rand -base64 32`)
   - `NEXTAUTH_URL` → your Vercel domain e.g. `https://neuroclaw.vercel.app`
   - `ANTHROPIC_API_KEY`
5. Deploy. On first deploy, Vercel runs `prisma migrate deploy` via the build command.
6. Seed the database once: `npx prisma db seed` from your local machine pointing at the production DB.

### Option B — Railway

```bash
npm install -g @railway/cli
railway login
railway new
railway add postgresql
```

Set env vars in the Railway dashboard, then:
```bash
railway up
```

### Option C — Docker Compose (self-hosted)

```bash
cp .env.example .env

# Required — fill in your Anthropic key
nano .env

# Start everything
docker-compose up -d

# Migrate (first time only)
docker-compose exec app npx prisma migrate deploy
docker-compose exec app npx prisma db seed
```

Accessible at http://localhost:3000

PGAdmin (dev profile): http://localhost:5050

---

## Database Management

```bash
# Open Prisma Studio (visual DB browser)
npx prisma studio

# Push schema changes without migration (dev only)
npx prisma db push

# Create a new migration
npx prisma migrate dev --name describe_your_change

# Deploy migrations in production
npx prisma migrate deploy

# Reset the database (destroys all data!)
npx prisma migrate reset
```

---

## Development Workflow

```bash
npm run dev          # Start dev server on :3000
npm run typecheck    # TypeScript type checking
npm run lint         # ESLint
npm test             # Jest unit tests
npm run build        # Production build (also validates env)
```

---

## Project Ports

| Service | Port | Notes |
|---|---|---|
| Next.js app | 3000 | Main application |
| PostgreSQL | 5432 | Database |
| Prisma Studio | 5555 | DB browser (`npx prisma studio`) |
| PGAdmin | 5050 | Docker dev profile only |

---

## API Keys Setup

### Anthropic API Key
1. Go to https://console.anthropic.com
2. Create an API key
3. Add to `ANTHROPIC_API_KEY` in your `.env.local`

The app uses:
- `claude-sonnet-4-20250514` for chat and rule generation
- `claude-haiku-4-5-20251001` for agent execution steps (cheaper, faster)

### Cost estimate
- ~$0.01–0.05 per swarm simulation run (depends on agent count)
- Chat messages: ~$0.001–0.005 per message

---

## Common Issues

**`Error: DATABASE_URL must be a valid PostgreSQL URL`**
→ Check `.env.local` exists and has the correct `DATABASE_URL`

**`PrismaClientInitializationError`**
→ PostgreSQL isn't running. Start with `docker start neuroclaw_db` or `brew services start postgresql`

**`NEXTAUTH_SECRET` error**
→ Run `openssl rand -base64 32` and paste the output into `.env.local`

**Build fails: `Can't resolve '@/...'`**
→ Run `npm install` again. Check `tsconfig.json` has `"@/*": ["./src/*"]` in paths.

**Simulation returns 401**
→ Make sure you're logged in. The `/api/swarms/:id/simulate` endpoint requires auth.

---

## Architecture Overview

```
Browser ──────────────────────────────────────────────────────────────────
  │
  ├── /dashboard              Server Component — renders swarm list from DB
  ├── /studio/[swarmId]       Server Component — loads swarm, mounts client shell
  │     ├── StudioShell       Client — hydrates Zustand store from server props
  │     ├── StudioCanvas      Client — SVG edges + draggable nodes
  │     ├── StudioRightPanel  Client — tabbed panel (chat | rules | inspector | logs)
  │     └── useSimulation     Hook — consumes SSE stream from /api/swarms/:id/simulate
  └── /hub                    Server Component — marketplace grid with search/filter

API ───────────────────────────────────────────────────────────────────────
  ├── /api/auth/[...nextauth]   JWT auth (NextAuth)
  ├── /api/swarms               CRUD
  ├── /api/swarms/:id/agents    Agent + connection management
  ├── /api/swarms/:id/simulate  SSE streaming execution engine
  ├── /api/swarms/:id/versions  Snapshot versioning
  ├── /api/rules                Symbolic rule CRUD + AI generation
  ├── /api/chat                 Streaming Claude assistant
  ├── /api/hub                  Public marketplace API
  ├── /api/hub/fork             Swarm forking
  └── /api/health               Health check + DB ping

State ─────────────────────────────────────────────────────────────────────
  Zustand (useCanvasStore)
    ├── nodes[]       — canvas agent nodes
    ├── edges[]       — wired connections
    ├── simLogs[]     — execution log lines
    ├── simTrace[]    — neuro-symbolic step trace
    ├── ruleChecks[]  — per-step rule evaluation results
    └── simMetrics    — steps / tokens / rules / duration
```
