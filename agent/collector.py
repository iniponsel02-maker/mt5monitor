import json
import os
import time
from datetime import datetime, timezone
from pathlib import Path

import MetaTrader5 as mt5
import requests
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

API_URL = os.getenv("API_URL", "http://localhost:3000/api/ingest")
AGENT_API_SECRET = os.getenv("AGENT_API_SECRET", "")
CONFIG_PATH = BASE_DIR / "config.json"


def load_config() -> dict:
    with CONFIG_PATH.open("r", encoding="utf-8") as f:
        return json.load(f)


def collect_terminal(terminal: dict) -> dict | None:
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
                        "symbol": pos.symbol,
                        "type": "BUY" if pos.type == 0 else "SELL",
                        "volume": float(pos.volume),
                        "openPrice": float(pos.price_open),
                        "currentPrice": float(pos.price_current),
                        "sl": float(pos.sl),
                        "tp": float(pos.tp),
                        "swap": float(pos.swap),
                        "profit": float(pos.profit),
                        "openTime": datetime.fromtimestamp(
                            pos.time, tz=timezone.utc
                        ).isoformat(),
                    }
                )

        terminal_info = mt5.terminal_info()
        is_connected = bool(terminal_info.connected) if terminal_info else False

        return {
            "accountNumber": str(account_info.login),
            "broker": str(account_info.company),
            "server": str(account_info.server),
            "currency": str(account_info.currency),
            "leverage": int(account_info.leverage),
            "isConnected": is_connected,
            "balance": float(account_info.balance),
            "equity": float(account_info.equity),
            "margin": float(account_info.margin),
            "freeMargin": float(account_info.margin_free),
            "marginLevel": float(account_info.margin_level),
            "floatingPl": float(account_info.profit),
            "positions": positions,
        }
    except Exception as exc:
        print(f"[ERROR] Exception collecting {name}: {exc}")
        return None
    finally:
        mt5.shutdown()


def main() -> None:
    if not AGENT_API_SECRET:
        raise RuntimeError("AGENT_API_SECRET is not set in agent/.env")

    config = load_config()
    poll_interval = int(config.get("poll_interval_seconds", 3))
    snapshot_interval_sec = int(config.get("snapshot_interval_minutes", 30)) * 60
    terminals = config.get("terminals", [])

    last_snapshot_time = 0.0
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {AGENT_API_SECRET}",
    }

    print(f"[INFO] MT5 Collector started. Pushing to {API_URL} every {poll_interval}s.")

    while True:
        loop_start = time.monotonic()
        now_wall = time.time()
        save_snapshot = (now_wall - last_snapshot_time) >= snapshot_interval_sec

        accounts = []
        for terminal in terminals:
            data = collect_terminal(terminal)
            if data is not None:
                accounts.append(data)

        if accounts:
            payload = {
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "saveSnapshot": save_snapshot,
                "accounts": accounts,
            }
            try:
                resp = requests.post(
                    API_URL, json=payload, headers=headers, timeout=5
                )
                if resp.status_code == 200:
                    if save_snapshot:
                        last_snapshot_time = now_wall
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
    main()
