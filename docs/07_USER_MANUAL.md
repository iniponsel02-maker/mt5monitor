# 07. PANDUAN PENGGUNA (USER MANUAL)

Panduan ini ditujukan untuk pengguna aplikasi web **MT5 Live Monitor** baik dengan peran **ADMIN** maupun **VIEWER**.

---

## 1. Login ke Aplikasi
1. Buka URL dashboard (misalnya `https://mt5monitor.vercel.app` atau `http://localhost:3000`).
2. Anda akan diarahkan otomatis ke halaman `/login`.
3. Masukkan **Email** dan **Password** yang diberikan oleh Admin (atau kredensial Admin default saat instalasi awal).
4. Klik **Sign In**.

> **Tips Keamanan:** Jika Anda login pertama kali sebagai Admin menggunakan password bawaan (`Admin123!`), segera ubah atau buat akun Admin baru dan kelola akses user dari panel Admin.

---

## 2. Mengganti Tema (Dark / Light Mode)
- **Desktop:** Klik tombol **Light** / **Dark** (ikon matahari/bulan) di pojok kanan atas bar navigasi.
- **Mobile:** Ketuk ikon matahari/bulan di bar atas aplikasi.
- **Halaman Login:** Tombol toggle tema tersedia di pojok kanan atas.
- Pilihan tema tersimpan otomatis di browser Anda.

---

## 3. Memahami Tampilan Dashboard

### A. Tampilan Desktop (`>= 768px`)
1. **Top Bar:**
   - **Indikator `LIVE`:** Titik hijau berkedip setiap 3 detik saat aplikasi mengambil data terbaru dari server. Polling berhenti otomatis jika tab browser tidak aktif/diminimalkan.
   - **Dropdown Filter Akun:** Pilih `All Accounts` atau salah satu akun MT5 tertentu.
   - **Tombol `Admin`:** Hanya muncul untuk role `ADMIN`.
   - **Tombol `Exit`:** Keluar dari sesi login.
2. **Global KPI Strip (4 Kartu Atas):**
   - **Total Balance:** Total saldo gabungan dari akun yang sedang ditampilkan.
   - **Total Equity:** Total ekuitas gabungan saat ini.
   - **Floating P/L:** Total profit/loss berjalan (hijau untuk profit `+`, merah untuk loss `-`).
   - **Active Terminals:** Jumlah terminal yang berstatus `ONLINE` dibanding total terminal terdaftar.
3. **Connected Terminals (Kartu Akun):**
   - Menampilkan Alias/Nomor Akun, Broker, Badge `ONLINE` / `OFFLINE`, Balance, Equity, Margin Level %, dan Floating P/L.
   - **Status `ONLINE` vs `OFFLINE`:** Terminal dianggap `ONLINE` jika menerima pembaruan data dalam **15 detik** terakhir. Jika agen lokal mati atau internet terputus > 15 detik, status otomatis berubah menjadi `OFFLINE`.
   - **Klik Kartu Akun:** Mengklik salah satu kartu akan memfilter KPI, tabel posisi terbuka, dan grafik khusus untuk akun tersebut (ditandai banner `Filtered view` di bagian atas). Klik kembali atau tekan **Show All Accounts** untuk mereset filter.
4. **Live Open Positions (Tabel Posisi):**
   - Menampilkan seluruh transaksi terbuka (`Account`, `Ticket`, `Symbol`, `Type BUY/SELL`, `Lots`, `Open Price`, `Current Price`, `SL / TP`, `Swap`, dan `Profit`).
5. **Balance & Equity Curve Chart:**
   - Menampilkan grafik area **Equity** (hijau) dan garis **Balance** (biru) yang bergerak live di ujung kanan setiap 3 detik.
   - Klik pill **Equity** atau **Balance** di legend grafik untuk menampilkan/menyembunyikan masing-masing garis beserta nilai terkininya.
   - Gunakan tombol **`24H | 7D | 30D`** di kanan atas grafik untuk mengubah rentang waktu.
6. **Closed Profit History (Today – 60D) & Risk Indicators:**
   - Menampilkan total profit terealisasi untuk **Today**, **Yesterday**, **7 Days**, **30 Days**, dan **60 Days** (beserta jumlah transaksi & Win Rate harian), plus grafik batang profit harian hingga 60 hari ke belakang.
   - Menampilkan **Floating Drawdown %** di KPI `Floating P/L`, ringkasan **Symbol Exposure** (total lot `BUY`/`SELL` per pair), serta badge peringatan `BROKER DC` / `LOW MARGIN` jika ada terminal yang bermasalah.

### B. Tampilan Mobile (`< 768px`)
Tampilan mobile dirancang menyerupai aplikasi trading Android dengan **Bottom Navigation Bar** berisi 4 tab:
1. **Overview:** Kartu ringkasan Total Equity & Floating P/L, kartu akun yang bisa digeser ke samping (*swipe*), dan grafik Balance & Equity Curve.
2. **Positions:** Chip filter akun di bagian atas dan daftar posisi terbuka dalam bentuk kartu yang mudah dibaca tanpa geser horizontal. Angka badge pada ikon tab menunjukkan jumlah posisi aktif.
3. **Terminals:** Daftar lengkap status dan metrik detail setiap terminal MT5 (Balance, Equity, Free Margin, Margin Level, Status Online/Offline). Mengetuk salah satu terminal akan langsung memfilter dan membuka tab **Positions** untuk akun tersebut.
4. **Account:** Informasi profil pengguna, pintasan ke **Admin Settings** (khusus `ADMIN`), dan tombol **Sign Out**.

---

## 4. Panduan Panel Admin (`/admin`)
Halaman ini hanya dapat diakses oleh pengguna dengan role **`ADMIN`**.

### A. Mengatur Alias Akun MT5
Secara default akun tampil menggunakan nomor login MT5 (misalnya `#51092834`). Agar mudah dikenali:
1. Buka menu **Admin** (`/admin`).
2. Pada bagian **MT5 Account Aliases**, ketik nama label yang diinginkan (contoh: `PropFirm - Phase 1`) di kolom input samping nomor akun.
3. Klik **Save** hingga muncul tanda `Saved`.

### B. Membuat User `VIEWER` Baru
Role `VIEWER` hanya dapat melihat akun yang Anda izinkan dan tidak bisa mengakses halaman `/admin`.
1. Pada bagian **Create Viewer User**, isi **Name**, **Email**, dan **Password** (minimal 6 karakter).
2. Pada bagian **Assign Permitted Accounts**, klik akun MT5 mana saja yang boleh dilihat oleh user tersebut.
3. Klik **Create Viewer**.

### C. Mengubah Akses atau Menghapus User
- Pada bagian **Users & Account Access**, klik nama akun di bawah user `VIEWER` untuk memberi atau mencabut akses secara langsung.
- Klik ikon tempat sampah di kanan baris user untuk menghapus user tersebut.
