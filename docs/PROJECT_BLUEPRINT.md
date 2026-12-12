# PROJECT BLUEPRINT: MT5 MULTI-ACCOUNT LIVE MONITOR

## 1. SYSTEM IDENTITY & STRICT CONSTRAINTS
You are acting as a Principal System Architect and Senior Full-Stack Engineer. We are building a **Multi-Terminal MetaTrader 5 (MT5) Real-Time Web Monitoring Dashboard**.

### Infrastructure & Free-Tier Optimization Rules (CRITICAL):
- **Hosting:** Vercel (Serverless Functions). **DO NOT** use persistent WebSockets (`socket.io` / `ws`) on Next.js API routes as Vercel serverless functions will timeout and fail.
- **Real-Time Strategy:** Use **Smart Short-Polling** via `TanStack Query` (React Query) or `SWR` with `refetchInterval: 3000` (3 seconds), combined with `visibilityState` pause (stop polling when browser tab is inactive to save Vercel invocations & Prisma DB reads).
- **Database:** PostgreSQL hosted on **Prisma Postgres (Free Tier)**. **DO NOT** insert a new database row every 3 seconds for live floating P/L. Use **UPSERT** on a `LiveAccountState` table and a `LivePositions` table so row counts stay minimal and DB storage/compute stays near zero. Only `INSERT` into `HistoricalSnapshots` every 15–30 minutes via cron or throttled agent checks.
- **Local Node:** Windows PC running multiple MT5 instances 24/7, acting as an **Outbound Push Agent** (no port forwarding required).

### UI/UX & Anti-AI-Slop Design Mandates:
- **Aesthetic:** Ultra-clean, institutional financial terminal vibe (inspired by Linear, Vercel Dashboard, and TradingView). High contrast, crisp borders (`1px solid`), subtle glassmorphism, zero bloat.
- **Anti-AI-Slop Rules:**
  - **NO** generic purple/blue neon gradients, floating 3D blobs, or fake marketing hero sections.
  - **NO** unaligned cards, inconsistent padding, or cluttered charts.
  - **Typography:** Use `Inter` or `Geist Sans` for UI and `Geist Mono` or `JetBrains Mono` with `tabular-nums` for ALL financial figures (Balance, Equity, Floating P/L, Prices, Lots) so numbers never jitter when updating.
  - **Color Semantics:** Strict, muted institutional palette. Deep slate/obsidian dark mode by default (`#09090B` background, `#121215` cards, `#27272A` borders). Emerald (`#10B981`) strictly for profit/buy, Rose (`#F43F5E`) strictly for loss/sell.
  - **Mobile-First:** Must look and feel like a native mobile trading app on viewports `< 768px` (bottom navigation or clean drawer, swipeable account cards, compact position rows).

---

## 2. TECH STACK & ENVIRONMENT

### A. Local Windows Agent (Data Collector)
- **Language:** Python 3.11+
- **Libraries:** `MetaTrader5`, `requests`, `python-dotenv`, `pydantic`
- **Process Manager:** NSSM (Non-Sucking Service Manager) to run as a resilient Windows Background Service.

### B. Cloud Web Application (Vercel + GitHub)
- **Framework:** Next.js 15+ (App Router, TypeScript strict mode)
- **Styling:** Tailwind CSS v4 + Shadcn/UI (customized to strict flat/crisp borders) + Lucide Icons
- **State & Data Fetching:** TanStack Query v5 (`@tanstack/react-query`)
- **ORM & Database:** Prisma ORM + Prisma Postgres (PostgreSQL)
- **Authentication:** Auth.js (NextAuth v5) with Credentials Provider (Email/Password) + Role-Based Access Control (`ADMIN`, `VIEWER`)
- **Charts:** Lightweight Charts (by TradingView) or Recharts (minimalist area chart)

---

## 3. DOCUMENTATION-FIRST WORKFLOW (MANDATORY)
**RULE FOR AI AGENT:** Do NOT write application source code yet. Before initializing Next.js or Python scripts, you must generate a comprehensive `/docs` directory containing the architectural specifications.

Create the following files inside `/docs`:
1. `docs/01_PRD.md` — Product Requirements Document (User personas, Admin vs Viewer flows, functional requirements, edge cases like MT5 terminal disconnect).
2. `docs/02_ARCHITECTURE.md` — System Architecture Diagram (ASCII/Mermaid), Outbound Push security model, Vercel serverless constraints, and polling optimization strategy.
3. `docs/03_DATABASE_SCHEMA.md` — Complete Prisma Schema design explaining the **Upsert-Only Live State** pattern vs **Throttled History** pattern to protect Prisma Free Tier limits.
4. `docs/04_API_CONTRACT.md` — Exact JSON payloads, HTTP headers (`x-agent-secret`), status codes, and validation rules between the Windows Python Agent and Next.js `/api/ingest` endpoint.
5. `docs/05_UI_UX_SPEC.md` — Mobile-first wireframe layouts, component hierarchy, typography rules (`tabular-nums`), color tokens, and anti-AI-slop checklist.
6. `docs/06_AGENT_SETUP.md` — Guide for configuring multi-path `terminal64.exe` in Python and deploying via NSSM on Windows.

---

## 4. EXECUTION ROADMAP (STEP-BY-STEP)

### Phase 1: Documentation & Blueprinting (Current Step)
- [ ] Initialize repository structure and create all 6 markdown files in `/docs`.
- [ ] Review and approve `/docs` specifications before writing code.

### Phase 2: Database & Next.js Foundation
- [ ] Scaffold Next.js (TypeScript, Tailwind, App Router) and configure Prisma with PostgreSQL.
- [ ] Implement `prisma/schema.prisma` (`User`, `TradingAccount`, `AccountAccess`, `LivePosition`, `EquitySnapshot`).
- [ ] Seed initial `ADMIN` user and test database connection.

### Phase 3: Secure Ingestion API & Auth
- [ ] Build `POST /api/ingest` secured with `AGENT_API_SECRET` header validation and Zod schema validation.
- [ ] Implement atomic Prisma `$transaction` to upsert account metrics and sync open positions (delete closed tickets, upsert active tickets).
- [ ] Configure NextAuth v5 with RBAC middleware (`ADMIN` sees all accounts; `VIEWER` sees only assigned accounts).

### Phase 4: Windows Python Multi-MT5 Agent
- [ ] Build `agent/config.json` to map multiple MT5 installation paths (`terminal64.exe`).
- [ ] Build `agent/collector.py` using `mt5.initialize(path=...)` loop with graceful error handling if one terminal is closed/frozen.
- [ ] Implement throttled snapshot flag (send `save_snapshot: true` only once every 30 minutes) to save DB writes.

### Phase 5: Mobile-First UI & Real-Time Dashboard
- [ ] Build Global Summary Header (Total Balance, Total Equity, Total Floating P/L across permitted accounts).
- [ ] Build Account Cards with online/offline heartbeat indicator (`lastUpdated > 15s` = Offline badge).
- [ ] Build Live Open Positions Table (Desktop) & Compact Position Cards (Mobile) with `tabular-nums`.
- [ ] Build Admin Panel to create `VIEWER` users and assign specific MT5 account numbers to them.

### Phase 6: Deployment & 24/7 Automation
- [ ] Push repository to GitHub and link to Vercel + Prisma Postgres.
- [ ] Configure Environment Variables on Vercel (`DATABASE_URL`, `AUTH_SECRET`, `AGENT_API_SECRET`).
- [ ] Install Python Agent as a Windows Service using NSSM on the 24/7 local trading PC.

---

## 5. FIRST PROMPT INSTRUCTION
Acknowledge this blueprint. Start **Phase 1** immediately by creating the `/docs` folder and writing `docs/01_PRD.md`, `docs/02_ARCHITECTURE.md`, and `docs/03_DATABASE_SCHEMA.md` first. Ask for confirmation before generating the remaining docs.
