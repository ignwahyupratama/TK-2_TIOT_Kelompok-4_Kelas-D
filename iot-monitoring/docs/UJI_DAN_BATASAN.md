# Catatan Verifikasi Paket

## Pemeriksaan yang dilakukan pada sumber
- Dicocokkan dengan `diagram.json` Hindi: DHT22 DATA pada GPIO 15 dan relay IN pada GPIO 26.
- Dicocokkan dengan `app.py` Chandra: endpoint POST `/api/telemetry`; field `temperature`, `humidity`, `fan_status`; status kipas harus string `ON` atau `OFF`.
- Dicocokkan dengan `database.py` Chandra: rentang suhu -40..80, kelembapan 0..100, status ON/OFF.
- Program menggunakan interval 10.000 ms dan ambang 30°C/28°C sesuai rancangan.

## Batas pengujian
Paket dibuat dengan pemeriksaan konsistensi kode dan kontrak integrasi. Lingkungan ini tidak menyediakan simulator Wokwi yang dapat dijalankan atau toolchain ESP32/Arduino untuk melakukan kompilasi firmware dan uji perangkat nyata. Karena itu, tidak diklaim telah lulus kompilasi Arduino atau uji end-to-end HTTP. Uji nyata wajib dilakukan mengikuti `PANDUAN_IMPLEMENTASI.md`.

## Catatan teknis
- `API_URL` harus diganti dengan alamat tunnel HTTPS yang aktif.
- `secureClient.setInsecure()` memudahkan pengujian TLS pada tunnel, tetapi tidak memverifikasi sertifikat. Ini hanya untuk demonstrasi kelas, bukan penggunaan produksi.
- Sketch mengasumsikan relay aktif-HIGH, sesuai definisi program awal Hindi. Jika indikator relay berperilaku terbalik, periksa jenis modul dan tukar nilai RELAY_ON/RELAY_OFF.
- Diagram Hindi menggunakan LED sebagai indikator beban pada kontak relay; bukan kipas DC fisik. Laporan harus menyebut aktuator yang disimulasikan sesuai komponen aktual pada diagram.
