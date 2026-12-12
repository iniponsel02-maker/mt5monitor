# 05. UI/UX & ANTI-AI-SLOP DESIGN SPECIFICATION

## 1. Visual Philosophy: Institutional Precision
The interface must look like a modern institutional trading terminal (Linear + TradingView aesthetic), prioritizing scannability, zero layout shift, and mobile ergonomics.

### Strict Anti-AI-Slop Rules
- **NO** decorative gradients, glow effects, 3D icons, or marketing landing pages. Root `/` redirects directly to `/dashboard` (if authenticated) or `/login`.
- **NO** unaligned cards or inconsistent spacing. Use a strict `4px/8px` grid system (`p-4`, `gap-3`, `gap-4`).
- **Tabular Figures (`tabular-nums`):** Every numerical value (prices, lots, P/L, percentages, balances) MUST use `font-mono tabular-nums` so columns remain rock-solid when digits change every 3 seconds.

## 2. Color System (Dark-Mode First)
- **Canvas Background:** `#09090B` (Zinc 950)
- **Card / Surface:** `#121215` with `1px solid #27272A` (Zinc 800) border
- **Hover / Active Surface:** `#18181B` (Zinc 900)
- **Primary Text:** `#FAFAFA` (Zinc 50)
- **Muted Label Text:** `#A1A1AA` (Zinc 400)
- **Profit / Buy Accent:** `#10B981` (Emerald 500) + subtle tint `rgba(16, 185, 129, 0.1)` for badges
- **Loss / Sell Accent:** `#F43F5E` (Rose 500) + subtle tint `rgba(244, 63, 94, 0.1)` for badges
- **Online Pulse:** `#22C55E` dot; **Offline Badge:** `#71717A` muted badge

## 3. Mobile-First Layout Hierarchy (`< 768px` vs Desktop)
1. **Top Bar (Sticky, `h-14`):**
   - Left: Minimalist logo + Live Sync indicator dot (pulses briefly on each 3s fetch).
   - Right: Account Filter Dropdown (`All Accounts` or specific account) + User Menu / Admin Settings link.
2. **Global KPI Strip (2x2 Grid on Mobile, 4-Column Row on Desktop):**
   - Card 1: `Total Balance`
   - Card 2: `Total Equity`
   - Card 3: `Floating P/L` (Colored Emerald/Rose with `+` or `-` prefix)
   - Card 4: `Active Terminals` (e.g., `3 / 3 Online`)
3. **Account Cards Carousel / Grid:**
   - Displays Alias (or Account Number), Broker tag, Balance, Equity, Margin Level %, and Floating P/L.
   - Clicking an account filters the Open Positions list below to that account (clicking again resets filter).
4. **Live Open Positions Section:**
   - **Mobile View (`< 768px`):** Render sleek stacked **Position Cards** instead of a horizontally scrolling table. Top row: `SYMBOL` + `BUY/SELL` badge + `Volume` on left; `Floating Profit` in bold monospace on right. Bottom row: `Open -> Current Price` and `SL / TP`.
   - **Desktop View (`>= 768px`):** High-density institutional data table with sticky header and subtle row hover.
5. **Equity Curve Chart:**
   - Clean, borderless area chart beneath positions with `24H | 7D | 30D` segmented toggle.
