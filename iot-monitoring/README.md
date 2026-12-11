# Sistem Monitoring Suhu dan Kelembapan Ruangan

Proyek IoT kelompok ini mengirim data dari ESP32 dan DHT22 ke backend Flask, menyimpan telemetry di SQLite, lalu menampilkannya pada dashboard web.

## Struktur folder

- `index.html`, `style.css`, `script.js`: dashboard web.
- `sketch.ino`: program ESP32; pin DHT22 GPIO 15 dan relay GPIO 26.
- `backend/`: Flask API, database helper, pengujian, dan utilitas backend.
- `docs/`: panduan implementasi, batas pengujian, referensi desain, dan bahan laporan.

## Menjalankan dashboard dan backend

Pastikan Python sudah terpasang. Buka PowerShell pada folder proyek.

### 1. Siapkan dan jalankan backend

Di Terminal 1:

```powershell
Set-Location .\backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m unittest -v test_api
.\.venv\Scripts\python.exe app.py
```

Server Flask berjalan di `http://127.0.0.1:5000`. Biarkan terminal tetap terbuka.
Database `backend/monitoring.db` dibuat otomatis saat server dimulai.

### 2. Jalankan dashboard

Buka Terminal 2 pada folder utama proyek:

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Buka `http://127.0.0.1:8000` di browser.

## Mengirim data sensor

ESP32 mengirim HTTP POST ke `/api/telemetry` dengan JSON berisi `temperature`, `humidity`, dan `fan_status` (`ON`/`OFF`). Dashboard mengambil data dari `/api/latest` dan `/api/history?limit=20`.

Untuk simulasi Wokwi online, jalankan tunnel HTTPS yang meneruskan ke `http://127.0.0.1:5000`, lalu masukkan alamat tunnel aktif beserta `/api/telemetry` ke `API_URL` di `sketch.ino`. Jangan gunakan URL tunnel sementara dari contoh atau commit sebagai konfigurasi permanen. Hentikan tunnel setelah pengujian; backend demonstrasi ini belum memakai autentikasi.

Status `HTTP 201` pada Serial Monitor menandakan telemetry diterima. Dashboard memperbarui data setiap 10 detik. Jika belum ada telemetry, tampilan tetap menunjukkan status backend terhubung dan menunggu data sensor.

## Dokumentasi

- [Panduan implementasi](docs/PANDUAN_IMPLEMENTASI.md)
- [Pengujian dan batasan](docs/UJI_DAN_BATASAN.md)
- [README backend dan kontrak API](backend/README.md)
- [Bahan laporan subbab 3.5](docs/bahan_laporan_3_5.md)

Program `backend/send_dummy.py` mengirim data contoh ke database. Gunakan hanya untuk demonstrasi UI; datanya bukan pembacaan sensor aktual.
