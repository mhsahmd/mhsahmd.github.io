# 💒 Buku Tamu Pernikahan dengan QR Code

Sistem buku tamu digital untuk acara pernikahan menggunakan QR Code. Tamu mendapatkan QR Code unik yang di-scan oleh petugas penerima tamu untuk konfirmasi kehadiran.

## 📋 Arsitektur Sistem

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  Admin Dashboard │────▶│  Google Apps      │◀────│  QR Scanner     │
│  (Blogspot Page) │     │  Script (API)     │     │  (Blogspot Page) │
└─────────────────┘     └────────┬─────────┘     └─────────────────┘
                                 │
                        ┌────────▼─────────┐
                        │  Google Sheets    │
                        │  (Database)       │
                        └──────────────────┘
                                 ▲
┌─────────────────┐              │
│  Undangan Tamu   │─────────────┘
│  (Blogspot Page) │
└─────────────────┘
```

## 📁 Struktur File

```
Buku Tamu QR/
├── README.md                          # Panduan ini
├── appscript/
│   └── Code.gs                        # Backend Google Apps Script
└── blogspot/
    ├── admin-dashboard.html           # Halaman admin kelola tamu
    ├── scanner.html                   # Halaman scan QR kehadiran
    └── undangan-tamu.html             # Halaman undangan digital tamu
```

## 🚀 Panduan Setup Lengkap

### LANGKAH 1: Buat Google Spreadsheet

1. Buka [Google Sheets](https://sheets.google.com) dan buat spreadsheet baru
2. Beri nama: **"Buku Tamu Pernikahan"**
3. **Salin ID Spreadsheet** dari URL:
   ```
   https://docs.google.com/spreadsheets/d/SPREADSHEET_ID_DISINI/edit
   ```
   Bagian `SPREADSHEET_ID_DISINI` adalah ID yang Anda butuhkan.

### LANGKAH 2: Setup Google Apps Script

1. Buka [Google Apps Script](https://script.google.com)
2. Klik **"New Project"** (Proyek Baru)
3. Hapus semua kode default di editor
4. **Copy-paste** seluruh isi file `appscript/Code.gs` ke editor
5. **Ganti** `YOUR_SPREADSHEET_ID_HERE` dengan ID Spreadsheet dari Langkah 1:
   ```javascript
   const SPREADSHEET_ID = 'paste_id_spreadsheet_anda_disini';
   ```
6. Klik **💾 Save** (Ctrl+S), beri nama project: "Buku Tamu QR API"

### LANGKAH 3: Deploy Apps Script sebagai Web App

1. Di Apps Script, klik menu **Deploy** → **New deployment**
2. Klik ikon ⚙️ → pilih **Web app**
3. Isi konfigurasi:
   - **Description**: Buku Tamu QR API
   - **Execute as**: **Me** (akun Anda)
   - **Who has access**: **Anyone** (siapa saja)
4. Klik **Deploy**
5. Klik **Authorize access** → pilih akun Google Anda → **Allow**
6. **⚠️ PENTING: Salin URL Web App** yang ditampilkan! Format:
   ```
   https://script.google.com/macros/s/XXXXXX.../exec
   ```
   URL ini adalah `API_URL` yang akan digunakan di semua halaman frontend.

> **💡 Tips:** Setiap kali mengubah Code.gs, Anda perlu membuat deployment baru:
> Deploy → New deployment (BUKAN Manage deployments)

### LANGKAH 4: Setup Blogspot

Anda membutuhkan 3 halaman (Page) di Blogspot:

#### 4a. Buat Blog di Blogspot
1. Buka [Blogger](https://www.blogger.com)
2. Buat blog baru atau gunakan blog yang sudah ada
3. Pilih template yang simpel/minimalis

#### 4b. Halaman Admin Dashboard
1. Di Blogger, klik **Pages** → **New Page**
2. Beri judul: **"Admin Buku Tamu"**
3. Klik tab **HTML view** (⚠️ PENTING: harus HTML, bukan Compose)
4. **Copy-paste** seluruh isi file `blogspot/admin-dashboard.html`
5. **Edit konfigurasi** di bagian `<script>`:
   ```javascript
   const API_URL = 'https://script.google.com/macros/s/XXXXX/exec';  // URL dari Langkah 3
   const UNDANGAN_URL = 'https://namablog.blogspot.com/p/undangan.html';  // URL halaman undangan (dari langkah 4d)
   const WEDDING_TITLE = 'Pernikahan Ahmad & Fatimah';  // Ganti nama pasangan
   const WEDDING_DATE = '15 November 2026';  // Ganti tanggal
   const WEDDING_VENUE = 'Grand Ballroom Hotel Mulia, Jakarta';  // Ganti venue
   ```
6. Klik **Publish**

#### 4c. Halaman Scanner QR
1. Klik **Pages** → **New Page**
2. Beri judul: **"Scanner Kehadiran"**
3. Klik tab **HTML view**
4. **Copy-paste** seluruh isi file `blogspot/scanner.html`
5. **Edit konfigurasi**:
   ```javascript
   const API_URL = 'https://script.google.com/macros/s/XXXXX/exec';  // URL dari Langkah 3
   const WEDDING_TITLE = 'Pernikahan Ahmad & Fatimah';
   ```
6. Klik **Publish**

#### 4d. Halaman Undangan Tamu
1. Klik **Pages** → **New Page**
2. Beri judul: **"Undangan"**
3. Klik tab **HTML view**
4. **Copy-paste** seluruh isi file `blogspot/undangan-tamu.html`
5. **Edit konfigurasi**:
   ```javascript
   const API_URL = 'https://script.google.com/macros/s/XXXXX/exec';
   const GROOM_NAME = 'Ahmad Fauzan';        // Nama mempelai pria
   const BRIDE_NAME = 'Fatimah Azzahra';      // Nama mempelai wanita
   const WEDDING_DATE = '15 November 2026';
   const WEDDING_TIME = '08:00 - 12:00 WIB';
   const AKAD_TIME = '08:00 WIB';
   const RESEPSI_TIME = '10:00 - 12:00 WIB';
   const WEDDING_VENUE = 'Grand Ballroom Hotel Mulia';
   const WEDDING_ADDRESS = 'Jl. Asia Afrika No. 8, Jakarta';
   const GOOGLE_MAPS_URL = 'https://maps.google.com/?q=Hotel+Mulia+Jakarta';
   ```
6. Klik **Publish**
7. **Salin URL** halaman ini dan paste ke `UNDANGAN_URL` di halaman Admin (langkah 4b)

### LANGKAH 5: Inisialisasi Sheet

1. Buka Google Spreadsheet dari Langkah 1
2. Anda akan melihat menu baru: **"Buku Tamu QR"** di menu bar
3. Klik **Buku Tamu QR** → **Setup Sheet**
4. Izinkan akses jika diminta
5. Sheet akan dibuat dengan header yang sudah diformat

---

## 📖 Cara Penggunaan

### 🔹 Bagi Admin (Sebelum Acara)

1. **Buka halaman Admin Dashboard** di Blogspot
2. **Tambah tamu** satu per satu atau sekaligus (bulk add)
3. Sistem otomatis membuat **QR Code unik** untuk setiap tamu
4. **Kirim undangan** ke tamu via WhatsApp (ada tombol share otomatis)
5. Tamu menerima link undangan digital yang berisi QR Code mereka

### 🔹 Bagi Tamu (Sebelum Acara)

1. Menerima **link undangan digital** via WhatsApp
2. Membuka link → melihat undangan pernikahan yang cantik
3. Melihat & **menyimpan QR Code** mereka (download/screenshot)
4. Bisa mengirim **ucapan & doa** melalui halaman undangan

### 🔹 Bagi Petugas Penerima Tamu (Saat Acara)

1. Buka **halaman Scanner** di HP/tablet
2. **Scan QR Code** tamu yang datang
3. Sistem otomatis:
   - ✅ Menampilkan informasi tamu
   - ✅ Mencatat waktu kehadiran
   - ✅ Mengubah status menjadi "Hadir"
4. Jika tamu sudah pernah di-scan, sistem memberi tahu bahwa sudah check-in
5. Monitor **statistik kehadiran** secara real-time

---

## 🎨 Fitur Utama

| Fitur | Deskripsi |
|-------|-----------|
| 📊 **Dashboard Statistik** | Total undangan, sudah hadir, belum hadir (real-time) |
| 👥 **Kelola Tamu** | Tambah, edit, hapus tamu dengan mudah |
| 📱 **QR Code Generator** | Auto-generate QR unik untuk setiap tamu |
| 📷 **QR Scanner** | Scan via kamera HP untuk check-in tamu |
| 💌 **Undangan Digital** | Halaman undangan cantik dengan QR tamu |
| 📲 **Share WhatsApp** | Kirim undangan langsung via WhatsApp |
| 🔊 **Sound Effects** | Bunyi sukses/error saat scan |
| 📊 **Export CSV** | Download data kehadiran dalam format CSV |
| ⏱️ **Countdown Timer** | Hitung mundur menuju hari pernikahan |
| 💬 **Ucapan & Doa** | Tamu bisa kirim pesan untuk pengantin |

---

## ⚙️ Konfigurasi Lanjutan

### Mengubah Data Setelah Deploy
Jika Anda mengubah `Code.gs`:
1. Buka project di [Apps Script](https://script.google.com)
2. Edit kode sesuai kebutuhan
3. **Deploy** → **New deployment** → **Deploy**
4. Gunakan URL deployment baru di halaman Blogspot

### Menambah Kolom di Spreadsheet
Anda bisa menambah kolom di Google Sheets (misalnya: Alamat, Email, dll), tetapi pastikan:
- Kolom A-H tetap sesuai format yang sudah ditentukan
- Kolom tambahan dimulai dari kolom I

### Keamanan
- Halaman Admin sebaiknya **tidak** dipublikasikan secara publik
- Anda bisa membatasi akses dengan pengaturan Blogspot (halaman private)
- URL Apps Script memiliki API key unik sehingga relatif aman

---

## 🛠️ Troubleshooting

| Masalah | Solusi |
|---------|--------|
| **"TypeError: Cannot read property"** | Pastikan SPREADSHEET_ID sudah benar |
| **QR Scanner tidak bisa buka kamera** | Pastikan akses kamera diizinkan di browser. Harus HTTPS. |
| **CORS Error** | Pastikan Apps Script di-deploy dengan akses "Anyone" |
| **Data tidak muncul** | Cek URL API_URL sudah benar & spreadsheet sudah di-setup |
| **Scan tidak berfungsi** | Pastikan QR code berisi format yang benar (WD-XXXXXXXX) |
| **Halaman Blogspot rusak** | Pastikan paste di mode HTML, bukan Compose |

---

## 📞 Format QR Code

Setiap tamu mendapatkan kode QR unik dengan format:
```
WD-XXXXXXXX
```
Dimana X adalah karakter hexadecimal (0-9, A-F).

QR Code berisi URL undangan lengkap:
```
https://namablog.blogspot.com/p/undangan.html?qr=WD-A1B2C3D4
```

---

## 📝 Lisensi

Proyek ini dibuat untuk keperluan pribadi. Silakan modifikasi sesuai kebutuhan Anda.

**Selamat menikah! 💒✨**
