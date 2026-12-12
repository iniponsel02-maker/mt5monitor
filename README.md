# MT5 Multi-Account Live Monitor

Dashboard pemantauan MetaTrader 5 (MT5) multi-terminal secara real-time dengan arsitektur **Outbound Push** dari PC/Server Windows lokal ke cloud (**Next.js 15 + Prisma + PostgreSQL + Vercel**).

## Fitur Utama
- **Multi-Terminal Collector (Python):** Mengambil data saldo, ekuitas, margin, dan posisi terbuka dari satu atau banyak terminal `terminal64.exe` setiap 3 detik.
- **Tampilan Terpisah Desktop & Mobile:**
  - **Desktop (`>= 768px`):** Institutional terminal view dengan KPI strip, grid kartu terminal, tabel posisi high-density, dan grafik kurva ekuitas.
  - **Mobile (`< 768px`):** Native app layout dengan bottom navigation bar (`Overview`, `Positions`, `Terminals`, `Account`).
- **Tema Dark & Light:** Mendukung mode gelap (default) dan terang dengan sinkronisasi otomatis pada grafik TradingView Lightweight Charts.
- **Role-Based Access Control (RBAC):** `ADMIN` (akses penuh + kelola alias & user) dan `VIEWER` (hanya melihat akun yang diizinkan).
- **Optimasi Free Tier:** Menggunakan *UPSERT-only* untuk live state dan *throttled snapshot* per 30 menit untuk menjaga jumlah baris database tetap minimal.

## Daftar Dokumentasi
| Dokumen | Deskripsi |
| :--- | :--- |
| [docs/07_USER_MANUAL.md](docs/07_USER_MANUAL.md) | **Manual Pengguna (Admin & Viewer):** Cara login, membaca dashboard, filter akun, tema, dan pengelolaan user. |
| [docs/08_DEVELOPER_AND_SERVER_SETUP.md](docs/08_DEVELOPER_AND_SERVER_SETUP.md) | **Manual Programmer & Server MT5:** Instalasi lengkap dari GitHub, setup database, Vercel, hingga instalasi Agent di server Windows yang menjalankan MT5. |
| [docs/PROJECT_BLUEPRINT.md](docs/PROJECT_BLUEPRINT.md) | Blueprint arsitektur & aturan optimasi sistem. |
| [01_PRD.md](01_PRD.md) | Product Requirements Document. |
| [02_ARCHITECTURE.md](02_ARCHITECTURE.md) | Diagram arsitektur dan model keamanan. |
| [03_DATABASE_SCHEMA.md](03_DATABASE_SCHEMA.md) | Spesifikasi skema database Prisma + PostgreSQL. |
| [04_API_CONTRACT.md](04_API_CONTRACT.md) | Kontrak payload JSON & endpoint API (`/api/ingest`, `/api/dashboard`). |
| [05_UI_UX_SPEC.md](05_UI_UX_SPEC.md) | Spesifikasi desain UI/UX. |
| [06_AGENT_SETUP.md](06_AGENT_SETUP.md) | Ringkasan konfigurasi agent Python & NSSM. |

## Quick Start (Ringkas)
Untuk panduan lengkap step-by-step dari awal (termasuk instalasi di server Windows yang sudah menjalankan MT5), lihat **[docs/08_DEVELOPER_AND_SERVER_SETUP.md](docs/08_DEVELOPER_AND_SERVER_SETUP.md)**.
