# 06. LOCAL WINDOWS PYTHON AGENT & NSSM SETUP

## 1. Directory Structure (`/agent`)
```text
/agent
  ├── collector.py       # Main polling & ingestion script
  ├── config.json        # List of MT5 terminal64.exe paths
  ├── requirements.txt   # MetaTrader5, requests, python-dotenv
  └── .env               # API_URL and AGENT_API_SECRET
```

## 2. Configuration Format (`agent/config.json`)
Map every installed MT5 instance on the 24/7 Windows server using forward slashes:
```json
{
  "poll_interval_seconds": 3,
  "snapshot_interval_minutes": 30,
  "terminals": [
    {
      "name": "Broker_A_Main",
      "path": "C:/Program Files/MetaTrader 5/terminal64.exe"
    },
    {
      "name": "Broker_B_Prop",
      "path": "C:/MT5_Terminals/BrokerB/terminal64.exe"
    },
    {
      "name": "Broker_C_Scalp",
      "path": "C:/MT5_Terminals/BrokerC/terminal64.exe"
    }
  ]
}
```

## 3. Collector Logic Requirements (`agent/collector.py`)
1. **Sequential Context Switching:** The official `MetaTrader5` Python library connects to one terminal process at a time. In each loop:
   - Call `mt5.initialize(path=terminal["path"], timeout=5000)`.
   - Verify `account_info = mt5.account_info()` is not `None`.
   - Fetch `positions = mt5.positions_get()`.
   - Format `type`: `0` -> `"BUY"`, `1` -> `"SELL"`.
   - Convert `pos.time` (Unix timestamp) to ISO-8601 UTC string.
   - Call `mt5.shutdown()` before moving to the next terminal in `config.json`.
2. **Snapshot Timer:** Track `last_snapshot_time` in memory. If `(now - last_snapshot_time) >= 1800` seconds, set `saveSnapshot = True` in the JSON payload and reset `last_snapshot_time`.
3. **HTTP Resilience:** Use `requests.post(API_URL, json=payload, headers=headers, timeout=5)` inside a `try/except` block so network hiccups never terminate the infinite `while True` loop.

## 4. Running 24/7 as a Windows Service (NSSM)
To ensure the Python script starts automatically on Windows boot and restarts if it crashes:
1. Download **NSSM (Non-Sucking Service Manager)** and place `nssm.exe` in `C:\nssm\`.
2. Open Command Prompt as **Administrator** and run:
   ```cmd
   C:\nssm\nssm.exe install MT5LiveMonitorAgent
   ```
3. In the NSSM GUI:
   - **Path:** `C:\Path\To\Python311\python.exe`
   - **Startup directory:** `C:\Path\To\Project\agent`
   - **Arguments:** `collector.py`
4. Under the **I/O** tab, redirect `Output (stdout)` and `Error (stderr)` to `C:\Path\To\Project\agent\agent.log` for easy debugging.
5. Start the service:
   ```cmd
   C:\nssm\nssm.exe start MT5LiveMonitorAgent
   ```
