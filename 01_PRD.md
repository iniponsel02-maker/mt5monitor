# 01. PRODUCT REQUIREMENTS DOCUMENT (PRD)

## 1. Overview
**MT5 Multi-Account Live Monitor** is a lightweight, real-time web dashboard that aggregates trading metrics and open positions from multiple MetaTrader 5 (MT5) terminals running on a 24/7 local Windows machine and broadcasts them securely to a cloud-hosted web interface.

## 2. User Roles & Permissions (RBAC)
1. **ADMIN (Owner / Master Trader)**
   - Can view all connected MT5 accounts and aggregated portfolio totals.
   - Can edit account aliases (e.g., renaming `50129384` to `PropFirm - Phase 1`).
   - Can create, edit, and delete `VIEWER` user accounts.
   - Can assign or revoke specific MT5 accounts to specific `VIEWER` users.
2. **VIEWER (Investor / Partner / Copy-Subscriber)**
   - Can only log in and view MT5 accounts explicitly assigned to them by the `ADMIN`.
   - Strictly read-only access; cannot modify aliases, users, or system settings.

## 3. Core Functional Requirements
- **FR-01 Multi-Terminal Ingestion:** The local Windows agent must sequentially read multiple local `terminal64.exe` instances and bundle their data into a single lightweight JSON payload sent every 3 seconds.
- **FR-02 Portfolio Aggregation:** The dashboard must display global totals (Total Balance, Total Equity, Total Floating P/L) dynamically calculated based on the user's permitted accounts.
- **FR-03 Terminal Health Monitoring:** Each account card must display an `ONLINE` or `OFFLINE` status badge. If `lastUpdated` exceeds `15 seconds` from the current server time, the UI automatically marks the terminal as `OFFLINE`.
- **FR-04 Live Open Positions:** Display active trades per account including `Ticket`, `Symbol`, `Type (BUY/SELL)`, `Volume (Lots)`, `Open Price`, `Current Price`, `SL/TP`, `Swap`, and `Floating Profit`.
- **FR-05 Equity Curve History:** Store periodic snapshots (every 30 minutes) to render a clean area chart showing Balance vs. Equity growth over 24H, 7D, and 30D timeframes.

## 4. Edge Cases & Resilience
- **Single Terminal Freeze/Crash:** If 1 out of 4 MT5 terminals on Windows is closed or disconnected from its broker, the Python agent must catch the exception, skip or flag that terminal as offline, and continue pushing data for the remaining 3 healthy terminals.
- **Internet Drop on Local PC:** If the local Windows PC loses internet, the agent logs the timeout error silently and retries on the next 3-second tick without crashing the process.
- **Inactive Browser Tab:** When a user minimizes the browser or switches tabs, frontend polling pauses immediately to preserve Vercel serverless function invocations and Prisma database read quotas.
