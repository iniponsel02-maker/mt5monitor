# 08. MANUAL PROGRAMMER & INSTALASI SERVER LOKAL MT5

Panduan teknis lengkap step-by-step dari awal: mulai dari mengambil kode dari GitHub, setup database & aplikasi web, deploy ke Vercel, hingga instalasi **Python Agent** di PC/VPS Windows yang sudah menjalankan MetaTrader 5.

---

## BAGIAN A: SETUP APLIKASI WEB (PROGRAMMER / CLOUD)

### Prasyarat
- **Node.js** v20+ (disarankan v22/v24+) & **npm**
- **Git**
- **PostgreSQL 15+** (lokal atau cloud seperti Prisma Postgres / Neon / Supabase)

### Langkah 1: Clone Repository dari GitHub
```powershell
git clone https://github.com/iniponsel02-maker/mt5monitor.git
cd mt5monitor
```

### Langkah 2: Install Dependensi Node.js
```powershell
npm install
```
*(Perintah `postinstall` akan otomatis menjalankan `prisma generate`.)*

### Langkah 3: Konfigurasi Environment (`.env`)
Salin file contoh menjadi `.env`:
```powershell
copy .env.example .env
```
Edit `.env` dan isi nilai berikut:
```env
# 1. URL koneksi PostgreSQL (untuk runtime aplikasi / Prisma Postgres pooled URL)
DATABASE_URL="postgresql://user:password@host:5432/mt5_monitor?schema=public"

# 2. Secret acak yang sama antara Next.js dan Python Agent
AGENT_API_SECRET="buat-string-acak-minimal-32-karakter"

# 3. Secret untuk enkripsi sesi NextAuth v5
AUTH_SECRET="buat-string-acak-base64-32-byte"

# 4. Wajib "true" untuk localhost next start atau reverse proxy
AUTH_TRUST_HOST="true"
```
> **Cara generate secret cepat via Node.js:**
> ```powershell
> node -e "const c=require('crypto'); console.log('AGENT_API_SECRET=' + c.randomBytes(32).toString('hex')); console.log('AUTH_SECRET=' + c.randomBytes(32).toString('base64'));"
> ```

### Langkah 4: Terapkan Skema Database & Seed Admin
```powershell
# Push skema Prisma ke PostgreSQL
npx prisma db push

# Seed user ADMIN awal (default: admin@mt5monitor.local / Admin123!)
npm run db:seed
```
*(Opsional untuk development lokal tanpa MT5: gunakan `npm run db:seed:demo` untuk mengisi akun & posisi contoh.)*

> **Catatan Prisma Postgres (Production):**
> Jika menggunakan Prisma Postgres yang memisahkan **Direct URL** dan **Pooled URL**, gunakan **Direct URL** (`db.prisma.io`) saat menjalankan `npx prisma db push` dan `npm run db:seed`, sedangkan `DATABASE_URL` aplikasi di Vercel menggunakan **Pooled URL** (`pooled.db.prisma.io`).

### Langkah 5: Jalankan di Local
```powershell
# Mode Development (hot-reload)
npm run dev

# Atau Mode Production Lokal
npm run build
npm run start
```
Buka `http://localhost:3000`.

### Langkah 6: Deploy ke Vercel
1. Hubungkan repository GitHub ke project Vercel.
2. Hubungkan database PostgreSQL (misalnya **Prisma Postgres** dari Vercel Marketplace).
3. Pastikan **Environment Variables** berikut terpasang di Vercel (**Settings → Environment Variables**) untuk `Production` dan `Preview`:
   - `DATABASE_URL` (Pooled connection string)
   - `AGENT_API_SECRET` (harus sama persis dengan `agent/.env` di server MT5)
   - `AUTH_SECRET`
   - `AUTH_TRUST_HOST` = `true`
4. Redeploy project Vercel agar environment variables aktif.

---

## BAGIAN B: INSTALASI AGENT DI SERVER WINDOWS YANG SUDAH MENJALANKAN MT5

Ikuti langkah-langkah ini secara berurutan pada **PC / VPS Windows 24/7** tempat MetaTrader 5 Anda berjalan.

### Prasyarat Server Lokal
- **Windows 10/11 atau Windows Server 2019/2022 (64-bit)**.
- **MetaTrader 5 (`terminal64.exe`)** sudah terinstal, terbuka, dan sudah login ke akun broker.
- **Python 3.11+** (64-bit) sudah terinstal. Saat instalasi Python di Windows, pastikan mencentang **"Add Python to PATH"**.
  - Cek versi Python di PowerShell/CMD:
    ```powershell
    python --version
    ```

### Langkah 1: Ambil Source Code dari GitHub ke Server Lokal
Buka **PowerShell** atau **CMD** di server lokal, lalu clone repository (atau download ZIP dari GitHub dan ekstrak):
```powershell
cd C:\
git clone https://github.com/iniponsel02-maker/mt5monitor.git
cd C:\mt5monitor
```
*(Jika server lokal hanya butuh folder `agent/`, Anda tetap bisa clone seluruh repo dan bekerja di dalam folder `C:\mt5monitor\agent` tanpa perlu menjalankan `npm install`.)*

### Langkah 2: Install Library Python Agent
Masuk ke folder proyek dan install dependensi Python:
```powershell
pip install -r agent\requirements.txt
```
Library yang terpasang: `MetaTrader5`, `requests`, dan `python-dotenv`.

### Langkah 3: Konfigurasi Kredensial Agent (`agent\.env`)
Salin `agent\.env.example` menjadi `agent\.env`:
```powershell
copy agent\.env.example agent\.env
```
Edit `agent\.env`:
```env
# Arahkan ke URL produksi Vercel Anda (atau http://localhost:3000/api/ingest untuk tes lokal)
API_URL="https://mt5monitor.vercel.app/api/ingest"

# Harus SAMA PERSIS dengan AGENT_API_SECRET yang ada di Vercel / .env server
AGENT_API_SECRET="isi-dengan-AGENT_API_SECRET-yang-sama"
```

### Langkah 4: Konfigurasi Path Terminal MT5 (`agent\config.json`)
Edit `agent\config.json` sesuai lokasi `terminal64.exe` yang aktif di server Windows Anda. Gunakan **garis miring (`/`)** untuk path:

**Contoh 1 Terminal:**
```json
{
  "poll_interval_seconds": 3,
  "snapshot_interval_minutes": 30,
  "terminals": [
    {
      "name": "Broker_A_Main",
      "path": "C:/Program Files/MetaTrader 5/terminal64.exe"
    }
  ]
}
```

**Contoh Multi-Terminal (lebih dari 1 MT5 dalam 1 PC):**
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
    }
  ]
}
```
> **Tips:** Untuk melihat path persis `terminal64.exe`, klik kanan shortcut MetaTrader 5 di Desktop → **Properties** → lihat kolom **Target**.

### Langkah 5: Uji Coba Jalankan Agent Secara Manual
Pastikan aplikasi **MetaTrader 5** di server sudah terbuka dan login, lalu jalankan:
```powershell
python agent\collector.py
```
**Output yang benar:**
```text
[INFO] MT5 Collector started. Pushing to https://mt5monitor.vercel.app/api/ingest every 3s.
[OK] 00:26:12 - Pushed 1 account(s) (snapshot=True)
[OK] 00:26:15 - Pushed 1 account(s) (snapshot=False)
```
Buka dashboard web di browser/HP — data Balance, Equity, dan Open Positions akan muncul dan memperbarui diri setiap 3 detik. Tekan `Ctrl+C` jika ingin menghentikan uji coba manual.

### Langkah 6: Jalankan Otomatis 24/7 Saat PC Restart / Mati Listrik

#### Opsi 1: File `.bat` di Windows Startup (Paling Mudah & Kompatibel dengan GUI MT5)
Karena library `MetaTrader5` berkomunikasi lewat IPC dengan jendela aplikasi MT5 di sesi desktop user, menjalankan agent di sesi user yang sama sangat stabil:
1. File **[agent/start_agent.bat](agent/start_agent.bat)** sudah tersedia (otomatis menunggu 15 detik saat booting agar MT5 selesai login, lalu menjalankan `collector.py` dalam loop auto-restart).
2. Klik kanan `agent\start_agent.bat` → **Create shortcut**.
3. Tekan `Win + R`, ketik `shell:startup`, lalu tekan **Enter**.
4. Pindahkan shortcut `start_agent.bat` tadi ke folder **Startup** tersebut.
5. *(Jika PC sering mati listrik dan menyala tanpa Anda mengetik password Windows, aktifkan Windows Auto-Login via `netplwiz` agar desktop & MT5 langsung terbuka otomatis.)*

#### Opsi 2: Windows Service (NSSM)
Agar agent tetap berjalan di background tanpa jendela CMD:
1. Download **NSSM (Non-Sucking Service Manager)** dan ekstrak `nssm.exe` (64-bit) ke `C:\nssm\nssm.exe`.
2. Cari lokasi lengkap `python.exe` Anda:
   ```powershell
   where.exe python
   ```
3. Buka **Command Prompt (CMD) as Administrator**, jalankan:
   ```cmd
   C:\nssm\nssm.exe install MT5LiveMonitorAgent
   ```
4. Pada jendela NSSM yang muncul, isi tab **Application**:
   - **Path:** `C:\Path\Ke\Python311\python.exe` (hasil dari `where.exe python`)
   - **Startup directory:** `C:\mt5monitor\agent`
   - **Arguments:** `collector.py`
5. Pada tab **I/O**, isi agar log mudah dipantau:
   - **Output (stdout):** `C:\mt5monitor\agent\agent.log`
   - **Error (stderr):** `C:\mt5monitor\agent\agent.log`
6. Klik **Install service**, lalu jalankan service:
   ```cmd
   C:\nssm\nssm.exe start MT5LiveMonitorAgent
   ```
7. Cek status service:
   ```cmd
   C:\nssm\nssm.exe status MT5LiveMonitorAgent
   ```

---

## BAGIAN C: TROUBLESHOOTING UMUM

| Gejala / Error | Penyebab | Solusi |
| :--- | :--- | :--- |
| `[WARN] Failed to initialize ... (-10003, IPC initialize failed)` | Path `terminal64.exe` di `agent/config.json` salah atau file tidak ada. | Periksa path di `agent/config.json` (gunakan `/`), pastikan MT5 sudah terinstal di path tersebut. |
| `[WARN] Ingest returned 401: Invalid agent secret` | `AGENT_API_SECRET` di `agent/.env` tidak sama dengan di Vercel / `.env` server. | Samakan nilai `AGENT_API_SECRET` di kedua tempat, lalu redeploy Vercel jika diubah. |
| `[WARN] Ingest returned 500` | Database belum di-push (`prisma db push`) atau `DATABASE_URL` salah. | Jalankan `npx prisma db push` menggunakan Direct URL PostgreSQL. |
| Terminal tampil `OFFLINE` di Dashboard | Agent lokal berhenti, internet server mati, atau tidak ada update > 15 detik. | Cek `agent/agent.log` atau jalankan ulang service `MT5LiveMonitorAgent`. |
| Login web error `Server configuration` | `AUTH_SECRET` atau `AUTH_TRUST_HOST` belum diset di Vercel. | Pastikan `AUTH_SECRET` dan `AUTH_TRUST_HOST=true` ada di Vercel Environment Variables, lalu redeploy. |
