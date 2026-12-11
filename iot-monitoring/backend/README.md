# Backend IoT Room Monitoring

## Windows / VS Code
Dari folder utama proyek, jalankan perintah berikut di PowerShell:

```powershell
Set-Location .\backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m unittest -v test_api
.\.venv\Scripts\python.exe app.py
```

Buka terminal kedua, di folder yang sama:

```powershell
.\.venv\Scripts\python.exe send_dummy.py --interval 10
.\.venv\Scripts\python.exe inspect_db.py
```

Gunakan browser untuk membuka `http://127.0.0.1:5000` dan endpoint GET di bawah. Program dummy mengirim 7 data; setiap eksekusi menambah 7 baris. Jalankan hanya untuk demonstrasi, bukan sebagai bukti pembacaan sensor aktual. Pengujian unittest memakai database sementara dan tidak mengubah `monitoring.db`.

## Kontrak API
- GET `/`: status server.
- POST `/api/telemetry`: Content-Type application/json. Body: `{"temperature":30.5,"humidity":65,"fan_status":"ON"}`. HTTP 201 jika diterima, 400 jika data tidak valid, 415 jika bukan JSON, 413 jika terlalu besar.
- GET `/api/latest`: `{"status":"success","data":{"id":1,"temperature":30.5,"humidity":65,"fan_status":"ON","timestamp":"2026-12-04T19:00:00.000+08:00"}}` (contoh). Data null jika kosong.
- GET `/api/history?limit=100`: `{"status":"success","data":[...]}`; terbaru dahulu, limit 1–1000.
- GET `/api/statistics`: `{"status":"success","data":{"count":1,"temperature":{"min":30.5,"max":30.5,"avg":30.5},"humidity":{"min":65,"max":65,"avg":65}}}` (contoh); agregasi seluruh data; nilai statistik null jika kosong.
- Error: `{"status":"error","message":"..."}` untuk kesalahan validasi.

Timestamp adalah waktu penerimaan server dalam WITA, bukan waktu pengukuran ESP32. Backend menyimpan status kipas dari ESP32, bukan menghitung hysteresis kembali. Data dummy hanya menguji penerimaan status, bukan membuktikan logika ESP32. Interval dummy adalah jeda setelah respons, bukan pengukuran sampling presisi.

## Integrasi
Dashboard dapat membaca API lokal dengan CORS. Server terikat pada 127.0.0.1; Wokwi online tidak dapat mengakses localhost laptop langsung. Gunakan jalur koneksi yang disepakati kelompok (misalnya tunnel menuju port 5000), ubah URL ESP32, dan uji kembali. Server ini untuk simulasi lokal: tidak ada autentikasi, CORS terbuka, jangan mengekspos ke publik secara permanen atau menggunakan data sensitif. Hentikan tunnel setelah demo.

## Bukti laporan
Ambil screenshot hasil unittest, terminal server, browser latest/history/statistics, dan inspect_db. Pisahkan data dummy dan data Wokwi; jangan klaim integrasi berhasil sebelum mendapat HTTP 201 dari ESP32 dan memeriksa data yang sama pada endpoint `/api/latest`.
