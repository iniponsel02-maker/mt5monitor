"""Local MT5 payload simulator for testing POST /api/ingest without MetaTrader 5."""

import os
import random
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

import requests
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

API_URL = os.getenv("API_URL", "http://localhost:3000/api/ingest")
AGENT_API_SECRET = os.getenv("AGENT_API_SECRET", "")


def main() -> None:
    if not AGENT_API_SECRET:
        raise RuntimeError("Set AGENT_API_SECRET in agent/.env (or environment).")

    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {AGENT_API_SECRET}",
    }

    xau_price = 2662.40
    eur_price = 1.0578
    tick = 0

    print(f"[SIM] Sending simulated MT5 ticks to {API_URL} every 3s. Ctrl+C to stop.")

    while True:
        tick += 1
        xau_price = round(xau_price + random.uniform(-1.2, 1.2), 2)
        eur_price = round(eur_price + random.uniform(-0.0005, 0.0005), 5)

        xau_profit = round((xau_price - 2650.40) * 10.0, 2)
        eur_profit = round((1.0542 - eur_price) * 50000.0, 2)

        now = datetime.now(timezone.utc)
        save_snapshot = tick == 1 or tick % 20 == 0
        today_str = now.strftime("%Y-%m-%d")
        yesterday_str = (now - timedelta(days=1)).strftime("%Y-%m-%d")
        two_days_str = (now - timedelta(days=2)).strftime("%Y-%m-%d")

        payload = {
            "timestamp": now.isoformat(),
            "saveSnapshot": save_snapshot,
            "accounts": [
                {
                    "accountNumber": "51092834",
                    "broker": "Exness-MT5Real",
                    "server": "Exness-MT5Real14",
                    "currency": "USD",
                    "leverage": 500,
                    "isConnected": True,
                    "balance": 10500.50,
                    "equity": round(10500.50 + xau_profit, 2),
                    "margin": 210.00,
                    "freeMargin": round(10290.50 + xau_profit, 2),
                    "marginLevel": round(((10500.50 + xau_profit) / 210.00) * 100, 2),
                    "floatingPl": xau_profit,
                    "positions": [
                        {
                            "ticket": "192837465",
                            "symbol": "XAUUSD",
                            "type": "BUY",
                            "volume": 0.10,
                            "openPrice": 2650.40,
                            "currentPrice": xau_price,
                            "sl": 2640.00,
                            "tp": 2680.00,
                            "swap": -1.20,
                            "profit": xau_profit,
                            "openTime": (now - timedelta(hours=3)).isoformat(),
                        }
                    ],
                    "dailyPerformances": [
                        {"date": two_days_str, "realizedProfit": 85.40, "tradesCount": 4, "winCount": 3},
                        {"date": yesterday_str, "realizedProfit": -32.10, "tradesCount": 3, "winCount": 1},
                        {"date": today_str, "realizedProfit": 142.80, "tradesCount": 6, "winCount": 5},
                    ],
                },
                {
                    "accountNumber": "88401290",
                    "broker": "ICMarketsSC",
                    "server": "ICMarketsSC-MT5-4",
                    "currency": "USD",
                    "leverage": 200,
                    "isConnected": True,
                    "balance": 15000.00,
                    "equity": round(15000.00 + eur_profit, 2),
                    "margin": 450.00,
                    "freeMargin": round(14550.00 + eur_profit, 2),
                    "marginLevel": round(((15000.00 + eur_profit) / 450.00) * 100, 2),
                    "floatingPl": eur_profit,
                    "positions": [
                        {
                            "ticket": "774129001",
                            "symbol": "EURUSD",
                            "type": "SELL",
                            "volume": 0.50,
                            "openPrice": 1.05420,
                            "currentPrice": eur_price,
                            "sl": 1.06100,
                            "tp": 1.04500,
                            "swap": 1.85,
                            "profit": eur_profit,
                            "openTime": (now - timedelta(hours=6)).isoformat(),
                        }
                    ],
                    "dailyPerformances": [
                        {"date": two_days_str, "realizedProfit": 110.00, "tradesCount": 2, "winCount": 2},
                        {"date": yesterday_str, "realizedProfit": 64.50, "tradesCount": 4, "winCount": 3},
                        {"date": today_str, "realizedProfit": -18.25, "tradesCount": 2, "winCount": 1},
                    ],
                },
            ],
        }

        try:
            resp = requests.post(API_URL, json=payload, headers=headers, timeout=5)
            print(f"[SIM] tick={tick} status={resp.status_code} snapshot={save_snapshot}")
        except requests.RequestException as exc:
            print(f"[SIM] error={exc}")

        time.sleep(3)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n[SIM] Stopped.")
