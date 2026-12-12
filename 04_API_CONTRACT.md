# 04. API CONTRACT SPECIFICATION

## 1. Agent Data Ingestion Endpoint
- **Endpoint:** `POST /api/ingest`
- **Headers:**
  - `Content-Type: application/json`
  - `Authorization: Bearer <AGENT_API_SECRET>`

### Request Payload Schema (Validated via Zod)
```json
{
  "timestamp": "2026-12-12T13:30:00Z",
  "saveSnapshot": false,
  "accounts": [
    {
      "accountNumber": "51092834",
      "broker": "Exness-MT5Real",
      "server": "Exness-MT5Real14",
      "currency": "USD",
      "leverage": 500,
      "isConnected": true,
      "balance": 10500.50,
      "equity": 10620.75,
      "margin": 210.00,
      "freeMargin": 10410.75,
      "marginLevel": 5057.50,
      "floatingPl": 120.25,
      "positions": [
        {
          "ticket": "192837465",
          "symbol": "XAUUSD",
          "type": "BUY",
          "volume": 0.10,
          "openPrice": 2650.40,
          "currentPrice": 2662.42,
          "sl": 2640.00,
          "tp": 2680.00,
          "swap": -1.20,
          "profit": 120.20,
          "openTime": "2026-12-12T10:15:00Z"
        }
      ]
    }
  ]
}
```

### Server Processing Logic (`/api/ingest`)
For each account in `payload.accounts`:
1. `prisma.tradingAccount.upsert(...)` using `accountNumber` as unique key, setting `lastUpdated = new Date()`.
2. Extract array of active `ticket` strings from `account.positions`.
3. `prisma.livePosition.deleteMany({ where: { tradingAccountId, ticket: { notIn: activeTickets } } })` to purge closed positions.
4. Loop through `account.positions` and `prisma.livePosition.upsert(...)` on `[tradingAccountId, ticket]`.
5. If `payload.saveSnapshot === true`, insert a record into `EquitySnapshot`.

### Responses
- `200 OK`: `{ "status": "ok", "processed": 3 }`
- `401 Unauthorized`: `{ "error": "Invalid agent secret" }`
- `400 Bad Request`: `{ "error": "Validation failed", "details": [...] }`

---

## 2. Dashboard Live Polling Endpoint
- **Endpoint:** `GET /api/dashboard`
- **Query Params (Opsional):**
  - `timeframe`: `24H` (default), `7D`, atau `30D`.
  - `accountId`: Filter metrik & kurva ke satu `TradingAccount.id` tertentu.
  - `includeCurve`: `1` (default) atau `0` (melewati query `EquitySnapshot` pada polling 3 detik agar hemat pembacaan database).
- **Auth:** Required (NextAuth Session Cookie)
- **Behavior:**
  - Checks user role. If `ADMIN`, fetches all `TradingAccount` records with `positions` ordered by `openTime desc`.
  - If `VIEWER`, fetches only `TradingAccount` records linked in `AccountAccess` for `session.user.id`.
  - Computes `isOnline: (Date.now() - account.lastUpdated.getTime()) < 15000` on the server.
- **Response (`200 OK`):**
```json
{
  "serverTime": "2026-12-12T13:30:03Z",
  "summary": {
    "totalBalance": 25500.50,
    "totalEquity": 25410.00,
    "totalFloatingPl": -90.50,
    "activeAccounts": 3,
    "totalOpenPositions": 4
  },
  "accounts": [ ... ]
}
```
