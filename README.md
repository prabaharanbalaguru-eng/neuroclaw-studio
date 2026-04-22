# ⬡ NeuroClaw Studio

**Production-ready full-stack platform for building hybrid neuro-symbolic Agentic AI systems.**

Build trustworthy agent swarms that combine neural LLM creativity with symbolic rule validation — visual builder, real execution, GDPR-compliant by design.

---

## Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript (strict) |
| Database | PostgreSQL + Prisma ORM |
| Auth | NextAuth.js (JWT + Credentials) |
| AI | Anthropic Claude API (streaming) |
| State | Zustand |
| Styles | Tailwind CSS |
| Validation | Zod |
| Container | Docker + Docker Compose |

---

## Quick Start (Local Dev)

### 1. Clone and install

```bash
git clone https://github.com/yourname/neuroclaw-studio
cd neuroclaw-studio
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Edit `.env.local`:
```env
DATABASE_URL="postgresql://user:pass@localhost:5432/neuroclaw"
NEXTAUTH_SECRET="$(openssl rand -base64 32)"
NEXTAUTH_URL="http://localhost:3000"
ANTHROPIC_API_KEY="sk-ant-api03-..."
```

### 3. Start PostgreSQL

```bash
# With Docker (recommended)
docker run -d \
  --name neuroclaw_db \
  -e POSTGRES_USER=neuroclaw \
  -e POSTGRES_PASSWORD=neuroclaw \
  -e POSTGRES_DB=neuroclaw \
  -p 5432:5432 \
  postgres:16-alpine
```

### 4. Set up database

```bash
npx prisma migrate dev --name init
npx prisma db seed
```

### 5. Start dev server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000)

**Demo account:** `demo@neuroclaw.io` / `demo1234`

---

## Docker (Full Stack)

```bash
# Copy and fill in your API key
cp .env.example .env

# Build and start everything
docker-compose up -d

# First run: migrate + seed
docker-compose exec app npx prisma migrate deploy
docker-compose exec app npx prisma db seed
```

Services:
- App: http://localhost:3000
- PGAdmin: http://localhost:5050 (dev profile only)

---

## API Reference

### Auth
```
POST /api/auth/register     — Create account
POST /api/auth/callback/credentials — Sign in (NextAuth)
```

### Swarms
```
GET    /api/swarms           — List user swarms
POST   /api/swarms           — Create swarm
GET    /api/swarms/:id       — Get swarm with agents + rules
PATCH  /api/swarms/:id       — Update name/description/runtime
DELETE /api/swarms/:id       — Delete swarm
```

### Agents
```
POST   /api/swarms/:id/agents   — Add agent or connection
PATCH  /api/swarms/:id/agents   — Batch update positions
DELETE /api/swarms/:id/agents   — Remove agent or connection
```

### Simulation (SSE streaming)
```
POST /api/swarms/:id/simulate   — Start simulation
  body: { mode: "NORMAL" | "CHAOS_TEST" | "DRY_RUN" }
  response: text/event-stream
  events: log | step | rule | metric | complete | error
```

### Symbolic Rules
```
GET    /api/rules           — List rules
POST   /api/rules           — Create rule or generate via AI
          { action: "generate", description: "..." }
PATCH  /api/rules/:id       — Toggle active / update
DELETE /api/rules/:id       — Delete rule
```

### AI Chat (streaming)
```
POST /api/chat              — Stream chat response
  body: { messages: [...], context: { swarmId, agentCount, ... } }
  response: text/plain (streamed)
```

---

## Project Structure

```
src/
├── app/
│   ├── api/                    # All API route handlers
│   │   ├── auth/               # NextAuth + register
│   │   ├── swarms/[id]/        # Swarm CRUD + agents + simulation
│   │   ├── rules/              # Symbolic rules CRUD + AI generation
│   │   └── chat/               # Streaming AI chat
│   ├── (auth)/                 # Login + register pages
│   ├── dashboard/              # Swarm list
│   └── studio/[swarmId]/       # Main editor
├── components/
│   ├── dashboard/              # SwarmCard, NewSwarmButton
│   ├── studio/                 # Shell, Topbar, Sidebar, Canvas, RightPanel
│   │   └── panels/             # AI Chat, Rules, Inspector, Sim Logs
│   └── ui/                     # Providers, Toaster
├── hooks/
│   ├── useCanvasStore.ts       # Zustand canvas + simulation state
│   ├── useSimulation.ts        # SSE streaming execution
│   ├── useChat.ts              # Streaming AI chat
│   └── useSwarmPersist.ts      # Debounced auto-save
├── lib/
│   ├── db.ts                   # Prisma singleton
│   ├── auth.ts                 # NextAuth config
│   ├── anthropic.ts            # AI client + streaming helpers
│   ├── validations.ts          # Zod schemas
│   ├── api.ts                  # Response helpers + auth guards
│   └── utils.ts                # cn(), formatMs(), etc.
├── types/
│   └── index.ts                # All TypeScript types + AGENT_DEFINITIONS
├── middleware.ts               # Route protection
prisma/
├── schema.prisma               # Full DB schema (13 models)
└── seed.ts                     # Demo data seeder
```

---

## Key Architecture Decisions

### Neuro-Symbolic Flow
Every agent execution follows: **Neural Proposal → Symbolic Validation → Execute → Output**
- Neural phase: LLM generates proposal (Claude Haiku in simulation)
- Symbolic phase: Active IF/THEN rules fire against the proposal
- Execute phase: Dispatch to selected runtime adapter (LangGraph etc.)
- Output: Aggregated + audited result

### Streaming Simulation (SSE)
The `/simulate` endpoint returns `text/event-stream`. The client reads events via `ReadableStream` and updates Zustand state in real-time — no polling, no WebSocket overhead.

### Pluggable Runtimes
Runtime is a field on the Swarm model. The simulation engine dispatches based on `swarm.runtime` — OpenClaw, LangGraph, CrewAI, and Custom are all adapter slots. Only `OPENCLAW` triggers safety warnings.

### Symbolic Rules Engine
Rules are stored in PostgreSQL as `IF <condition> THEN <action>` text. They are loaded at execution time and evaluated against agent actions. Violations are persisted to `RuleViolation` with full context for audit.

---

## Deployment

### Vercel + Neon PostgreSQL (recommended)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod

# Set environment variables in Vercel dashboard:
# DATABASE_URL, NEXTAUTH_SECRET, NEXTAUTH_URL, ANTHROPIC_API_KEY
```

### Railway

```bash
railway login
railway new
railway add postgresql
railway up
```

---

## Roadmap

- [x] Phase 1 — Visual builder, neuro-symbolic engine, SSE simulation, symbolic rules, AI chat
- [ ] Phase 2 — ClawHub marketplace, real-time collaboration, swarm versioning
- [ ] Phase 3 — Enterprise SSO, advanced audit reports, custom runtime SDK

---

## License

MIT — see [LICENSE](LICENSE)
