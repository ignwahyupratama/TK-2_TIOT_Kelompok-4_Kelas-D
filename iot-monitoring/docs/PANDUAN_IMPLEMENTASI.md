# Panduan Implementasi dan Dokumentasi Subbab 3.3–3.4

Panduan ini khusus pekerjaan Purnama: program ESP32, pembacaan DHT22, logika hysteresis, koneksi Wi-Fi, dan pengiriman HTTP POST.

## A. Persiapan file dari Hindi
1. Ekstrak ZIP rangkaian Hindi.
2. Buka `wokwi-project.txt`, lalu buka tautan proyek Wokwi yang tercantum.
3. Pastikan rangkaian memakai ESP32 DevKit, DHT22 pada GPIO 15, dan relay pada GPIO 26.
4. Duplikasikan proyek atau simpan salinan sebelum mengubah program agar pekerjaan asli Hindi tetap aman.
5. Buka tab `sketch.ino`, ganti seluruh isinya dengan `sketch.ino` dari paket Purnama.
6. Pastikan library `DHT sensor library for ESPx` tersedia di Library Manager Wokwi. Program memakai `#include <DHTesp.h>`.

## B. Menjalankan pengujian lokal sensor dan aktuator
1. Pada awal pengujian, biarkan `API_URL` belum diganti. Program tetap membaca sensor dan mengendalikan relay; pengiriman HTTP dilewati dengan pesan bahwa URL belum dikonfigurasi.
2. Klik Start Simulation.
3. Buka Serial Monitor dan atur baud rate 115200.
4. Klik komponen DHT22 dan ubah nilai Temperature serta Humidity.
5. Uji kondisi berikut secara berurutan. Tunggu pembacaan berikutnya (maksimal sekitar 10 detik):
   - 25°C: kipas OFF.
   - 30°C: kipas ON.
   - 32°C: kipas tetap ON.
   - 29°C setelah 32°C: kipas tetap ON.
   - 28°C: kipas OFF.
   - 27°C: kipas tetap OFF.
6. Amati output Serial Monitor dan indikator LED pada rangkaian. LED di rangkaian Hindi adalah indikator visual jalur relay, bukan kipas fisik.
7. Ambil screenshot rangkaian dan Serial Monitor untuk bukti subbab 3.3.

Catatan: status pada rentang antara 28°C dan 30°C bergantung pada status sebelumnya. Uji 29°C setelah 32°C harus menghasilkan ON, sedangkan 29°C setelah 27°C harus menghasilkan OFF.

## C. Menyiapkan backend Chandra
Ikuti `backend/README.md`. Dari folder utama proyek, buka `backend` dan jalankan PowerShell:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m unittest -v test_api
.\.venv\Scripts\python.exe app.py
```

Server berjalan pada `http://127.0.0.1:5000`. Jangan mengubah nama field JSON: backend menerima `temperature`, `humidity`, dan `fan_status` dengan nilai kipas `ON`/`OFF`.

## D. Menghubungkan Wokwi online ke server laptop
Wokwi online tidak dapat mengakses `localhost` laptop secara langsung. Untuk uji integrasi, server lokal perlu diteruskan melalui URL HTTPS publik sementara (tunnel).

1. Jalankan Flask pada port 5000.
2. Jalankan tunnel HTTPS yang meneruskan trafik ke `http://127.0.0.1:5000` (misalnya layanan tunneling yang disetujui kelompok).
3. Salin hostname HTTPS yang diberikan tunnel, misalnya `https://nama-tunnel.example` (contoh format saja).
4. Pada `sketch.ino`, ubah:
   `https://GANTI-DENGAN-URL-TUNNEL/api/telemetry`
   menjadi:
   `https://HOST-TUNNEL-AKTUAL/api/telemetry`
   Jangan menambahkan `/api/telemetry` dua kali.
5. Simpan program, jalankan ulang simulasi, dan pastikan Serial Monitor menunjukkan HTTP Status `201` dan pesan telemetry berhasil diterima.
6. Di browser laptop, buka `http://127.0.0.1:5000/api/latest`. Pastikan data terbaru berisi suhu, kelembapan, dan status kipas yang sama dengan Serial Monitor.
7. Periksa `http://127.0.0.1:5000/api/history?limit=20` untuk riwayat.
8. Hentikan tunnel setelah pengujian. Jangan gunakan tunnel publik permanen; backend contoh belum memakai autentikasi.

Jika Wokwi tidak tersambung:
- Pastikan Wi-Fi pada sketch adalah `Wokwi-GUEST` dengan password kosong.
- Pastikan tunnel aktif dan URL menggunakan HTTPS.
- Pastikan URL mengarah ke path `/api/telemetry`.
- Pastikan Flask masih berjalan pada port 5000.
- Periksa log Flask dan Serial Monitor.
- Coba akses URL tunnel dari browser laptop. Respons root atau endpoint API menunjukkan tunnel dapat dijangkau, tetapi keberhasilan POST tetap harus dibuktikan melalui respons 201 dari ESP32.

## E. Dokumentasi untuk subbab laporan

### 3.3 Implementasi Program ESP32
Poin yang dapat dijelaskan:
- Program ditulis dalam C++ menggunakan Arduino framework pada ESP32.
- Sensor DHT22 dihubungkan ke GPIO 15 dan relay ke GPIO 26, mengikuti rangkaian virtual Hindi.
- Pembacaan suhu dan kelembapan dilakukan setiap 10 detik.
- Program memeriksa hasil pembacaan agar nilai NaN tidak diproses atau dikirim.
- Kendali kipas memakai hysteresis: kipas ON saat suhu >= 30°C, OFF saat suhu <= 28°C, dan mempertahankan status sebelumnya pada rentang di antaranya.
- ESP32 tetap menjalankan kendali lokal meskipun koneksi Wi-Fi atau server tidak tersedia.
- Program menampilkan nilai sensor, status kipas, dan hasil komunikasi pada Serial Monitor.

### 3.4 Simulasi Komunikasi dan Pengiriman Data
Poin yang dapat dijelaskan:
- ESP32 terhubung ke jaringan Wi-Fi `Wokwi-GUEST` saat simulasi online.
- Data dikirim menggunakan HTTP POST dengan Content-Type `application/json`.
- Endpoint tujuan adalah `/api/telemetry` pada backend Flask Chandra.
- Payload JSON memuat `temperature` (°C), `humidity` (%RH), dan `fan_status` (`ON`/`OFF`).
- Respons HTTP 201 menjadi bukti bahwa backend berhasil menerima dan menyimpan telemetry.
- Jika server tidak dapat dijangkau, program mencatat kegagalan pada Serial Monitor dan pembacaan serta kontrol lokal tetap berjalan.

**Jangan menulis bahwa integrasi berhasil sebelum memperoleh bukti HTTP 201 dan data yang sama terlihat pada endpoint `/api/latest`.**

## F. Screenshot yang perlu dikumpulkan Purnama
1. Kode ESP32 pada editor Wokwi (bagian setup, pembacaan sensor, hysteresis).
2. Serial Monitor untuk suhu di bawah 28°C dan status kipas OFF.
3. Serial Monitor untuk suhu >= 30°C dan status kipas ON.
4. Serial Monitor untuk suhu 29°C setelah kondisi ON dan setelah kondisi OFF.
5. Serial Monitor yang menampilkan payload JSON dan HTTP 201 setelah integrasi.
6. Endpoint `/api/latest` yang menunjukkan data yang diterima server.

Cantumkan tanggal/jam pengujian dan jangan mengedit screenshot agar tampak seperti hasil pengujian yang tidak dilakukan.
