# 02. SYSTEM ARCHITECTURE & FREE-TIER OPTIMIZATION

## 1. High-Level Data Flow (Outbound Push Model)
To avoid exposing the local Windows trading server to the public internet (no port forwarding, no static IP required), communication is strictly **Outbound** from the local PC to Vercel.

```text
[ Windows 24/7 Local Server ]
  ├── MT5 Terminal A (Broker X) ──┐
  ├── MT5 Terminal B (Broker Y) ──┼──> [ Python Collector Agent ]
  └── MT5 Terminal C (Broker Z) ──┘           │
                                              │ HTTPS POST /api/ingest
                                              │ (Every 3s + x-agent-secret)
                                              ▼
                                   [ Vercel Serverless API ]
                                              │
                                              │ Atomic Prisma \$transaction
                                              │ (UPSERT Live State)
                                              ▼
                                   [ Prisma Postgres (Free) ]
                                              ▲
                                              │ Smart Polling (Every 3s)
                                              │ (Paused when tab hidden)
                                   [ Next.js Mobile-First UI ]
```

## 2. Vercel & Prisma Free-Tier Survival Strategy
Standard real-time apps exhaust serverless and database quotas within hours. This system enforces three strict architectural patterns:

1. **Zero Persistent WebSockets:** Vercel Serverless Functions cannot maintain stateful WebSocket connections. Instead, Next.js serves fast edge-cached JSON via `GET /api/dashboard`, consumed by `TanStack Query` on the client.
2. **Database Row Ceiling (UPSERT-Only Live Data):**
   - Inserting a new row every 3 seconds equals `28,800 rows/day` per account.
   - Instead, `TradingAccount` stores current `balance`, `equity`, and `floatingPl` directly on the account row via `UPDATE`.
   - `LivePosition` stores only currently open trades. When a trade closes on MT5, its row is deleted from `LivePosition`. Total database rows remain under **100 rows** indefinitely.
3. **Throttled Time-Series Snapshots:**
   - The Python agent tracks an internal timer and sets `"saveSnapshot": true` in the payload only **once every 30 minutes** (48 rows/day per account).
   - `EquitySnapshot` rows older than 30 days can be pruned automatically during ingestion.

## 3. Security Architecture
- **Agent Authentication:** `POST /api/ingest` rejects any request missing a matching `Authorization: Bearer <AGENT_API_SECRET>` header using constant-time string comparison.
- **User Authentication:** Auth.js (NextAuth v5) using HTTP-only encrypted session cookies (`JWT` strategy) with bcrypt password hashing.
- **Data Isolation:** Every `GET` endpoint filters `TradingAccount` queries by `session.user.id` unless `session.user.role === 'ADMIN'`.
