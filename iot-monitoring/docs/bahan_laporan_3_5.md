# 3.5 Simulasi Backend dan Database

Backend sistem dirancang menggunakan Python Flask sebagai penyedia layanan REST API dan SQLite sebagai media penyimpanan data. Backend menerima data suhu, kelembapan, dan status kipas melalui HTTP POST dengan format JSON. Data yang diterima diperiksa sebelum disimpan ke database. Backend juga menyediakan layanan HTTP GET untuk menampilkan data terbaru, riwayat, serta statistik suhu dan kelembapan pada dashboard.

Database monitoring.db terdiri atas tabel telemetry dengan atribut id (INTEGER, primary key), temperature (REAL), humidity (REAL), fan_status (TEXT), dan timestamp (TEXT). ID dibuat otomatis, sedangkan timestamp dicatat oleh server dalam zona waktu WITA. Validasi mencakup suhu -40 sampai 80 °C, kelembapan 0 sampai 100%, dan status kipas ON atau OFF. Status kipas diterima dari sumber data; pengendalian hysteresis merupakan tanggung jawab ESP32.

Pengujian mandiri dirancang dengan tujuh data dummy yang dikirim melalui program Python. Pengujian langsung modul SQLite pada database sementara telah berhasil menyimpan tujuh data, membaca data terbaru dan riwayat, serta menghitung statistik. Suhu minimum 25 °C, maksimum 32 °C, rata-rata 28,5714285714 °C; kelembapan minimum 60%, maksimum 65%, rata-rata 61,8571428571%. Hasil tersebut merupakan hasil pengujian penyimpanan langsung, bukan pengiriman HTTP atau pengujian ESP32.

[Tambahkan tangkapan layar terminal Flask dan hasil unittest setelah dijalankan di laptop.]

[Tambahkan hasil pengiriman data dummy melalui HTTP, jumlah data aktual, dan tangkapan layar database/API.]

[Tambahkan hasil integrasi ESP32 dan dashboard setelah pengujian bersama anggota kelompok.]
