import json
import math
import os
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

import MetaTrader5 as mt5
import requests
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

API_URL = os.getenv("API_URL", "http://localhost:3000/api/ingest")
AGENT_API_SECRET = os.getenv("AGENT_API_SECRET", "")
CONFIG_PATH = BASE_DIR / "config.json"


def safe_float(value: object, default: float = 0.0) -> float:
    try:
        num = float(value)  # type: ignore[arg-type]
        return num if math.isfinite(num) else default
    except (TypeError, ValueError):
        return default


def safe_int(value: object, default: int = 100) -> int:
    try:
        num = int(value)  # type: ignore[arg-type]
        return max(0, num)
    except (TypeError, ValueError):
        return default


def load_config() -> dict:
    with CONFIG_PATH.open("r", encoding="utf-8") as f:
        return json.load(f)


def collect_daily_performances(lookback_days: int) -> list[dict]:
    now_utc = datetime.now(timezone.utc)
    start_utc = (now_utc - timedelta(days=lookback_days)).replace(
        hour=0, minute=0, second=0, microsecond=0
    )

    deals = mt5.history_deals_get(start_utc, now_utc + timedelta(minutes=5))
    buckets: dict[str, dict] = {}

    # Ensure today's date always exists even if 0 trades closed today
    today_str = now_utc.strftime("%Y-%m-%d")
    buckets[today_str] = {
        "date": today_str,
        "realizedProfit": 0.0,
        "tradesCount": 0,
        "winCount": 0,
    }

    if not deals:
        return list(buckets.values())

    deal_entry_out = getattr(mt5, "DEAL_ENTRY_OUT", 1)
    deal_entry_inout = getattr(mt5, "DEAL_ENTRY_INOUT", 2)
    deal_entry_out_by = getattr(mt5, "DEAL_ENTRY_OUT_BY", 3)
    closing_entries = {deal_entry_out, deal_entry_inout, deal_entry_out_by}

    deal_type_buy = getattr(mt5, "DEAL_TYPE_BUY", 0)
    deal_type_sell = getattr(mt5, "DEAL_TYPE_SELL", 1)
    trade_types = {deal_type_buy, deal_type_sell}

    for deal in deals:
        if deal.type not in trade_types or deal.entry not in closing_entries:
            continue

        day_str = datetime.fromtimestamp(deal.time, tz=timezone.utc).strftime(
            "%Y-%m-%d"
        )
        net_profit = (
            safe_float(deal.profit)
            + safe_float(deal.swap)
            + safe_float(deal.commission)
            + safe_float(getattr(deal, "fee", 0.0))
        )

        entry = buckets.setdefault(
            day_str,
            {
                "date": day_str,
                "realizedProfit": 0.0,
                "tradesCount": 0,
                "winCount": 0,
            },
        )
        entry["realizedProfit"] = round(entry["realizedProfit"] + net_profit, 2)
        entry["tradesCount"] += 1
        if net_profit > 0:
            entry["winCount"] += 1

    return sorted(buckets.values(), key=lambda x: x["date"])


def collect_terminal(
    terminal: dict, include_perf: bool, lookback_days: int
) -> dict | None:
    name = terminal.get("name", "unknown")
    path = terminal.get("path")
    if not path:
        return None

    try:
        if not mt5.initialize(path=path, timeout=5000):
            print(f"[WARN] Failed to initialize {name}: {mt5.last_error()}")
            return None

        account_info = mt5.account_info()
        if account_info is None:
            print(f"[WARN] account_info() returned None for {name}")
            return None

        positions_raw = mt5.positions_get()
        positions = []
        if positions_raw:
            for pos in positions_raw:
                positions.append(
                    {
                        "ticket": str(pos.ticket),
                        "symbol": str(pos.symbol),
                        "type": "BUY" if pos.type == 0 else "SELL",
                        "volume": max(0.0, safe_float(pos.volume)),
                        "openPrice": safe_float(pos.price_open),
                        "currentPrice": safe_float(pos.price_current),
                        "sl": safe_float(pos.sl),
                        "tp": safe_float(pos.tp),
                        "swap": safe_float(pos.swap),
                        "profit": safe_float(pos.profit),
                        "openTime": datetime.fromtimestamp(
                            pos.time, tz=timezone.utc
                        ).isoformat(),
                    }
                )

        terminal_info = mt5.terminal_info()
        is_connected = bool(terminal_info.connected) if terminal_info else False

        payload: dict = {
            "accountNumber": str(account_info.login),
            "broker": str(account_info.company or "Unknown").strip() or "Unknown",
            "server": str(account_info.server or "Unknown").strip() or "Unknown",
            "currency": str(account_info.currency or "USD").strip() or "USD",
            "leverage": safe_int(account_info.leverage, 100),
            "isConnected": is_connected,
            "balance": safe_float(account_info.balance),
            "equity": safe_float(account_info.equity),
            "margin": safe_float(account_info.margin),
            "freeMargin": safe_float(account_info.margin_free),
            "marginLevel": safe_float(account_info.margin_level),
            "floatingPl": safe_float(account_info.profit),
            "positions": positions,
        }

        if include_perf:
            payload["dailyPerformances"] = collect_daily_performances(lookback_days)

        return payload
    except Exception as exc:
        print(f"[ERROR] Exception collecting {name}: {exc}")
        return None
    finally:
        mt5.shutdown()


def main() -> None:
    if not AGENT_API_SECRET:
        raise RuntimeError("AGENT_API_SECRET is not set in agent/.env")

    config = load_config()
    poll_interval = max(1, int(config.get("poll_interval_seconds", 3)))
    snapshot_interval_sec = max(1, int(config.get("snapshot_interval_minutes", 30))) * 60
    perf_interval_sec = max(30, int(config.get("performance_interval_seconds", 60)))
    terminals = config.get("terminals", [])

    last_snapshot_time = 0.0
    last_perf_time = 0.0
    first_perf_sync = True

    session = requests.Session()
    session.headers.update(
        {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {AGENT_API_SECRET}",
        }
    )

    print(f"[INFO] MT5 Collector started. Pushing to {API_URL} every {poll_interval}s.")

    while True:
        loop_start = time.monotonic()
        now_wall = time.time()
        save_snapshot = (now_wall - last_snapshot_time) >= snapshot_interval_sec
        include_perf = (now_wall - last_perf_time) >= perf_interval_sec
        lookback_days = 60 if first_perf_sync else 2

        accounts = []
        for terminal in terminals:
            data = collect_terminal(terminal, include_perf, lookback_days)
            if data is not None:
                accounts.append(data)

        if accounts:
            payload = {
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "saveSnapshot": save_snapshot,
                "accounts": accounts,
            }
            try:
                resp = session.post(API_URL, json=payload, timeout=10)
                if resp.status_code == 200:
                    if save_snapshot:
                        last_snapshot_time = now_wall
                    if include_perf:
                        last_perf_time = now_wall
                        first_perf_sync = False
                    print(
                        f"[OK] {datetime.now().strftime('%H:%M:%S')} - Pushed {len(accounts)} account(s) (snapshot={save_snapshot})"
                    )
                else:
                    print(f"[WARN] Ingest returned {resp.status_code}: {resp.text}")
            except requests.RequestException as exc:
                print(f"[WARN] Network error pushing payload: {exc}")

        elapsed = time.monotonic() - loop_start
        sleep_for = max(0.5, poll_interval - elapsed)
        time.sleep(sleep_for)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n[INFO] MT5 Collector stopped.")
