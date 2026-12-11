/*
 * TK2 TIOT - Kelompok 4
 * Sistem Monitoring Suhu dan Kelembapan Ruangan
 * Bagian Purnama: program ESP32 (C++ / Arduino)
 *
 * Kompatibel dengan rangkaian Hindi:
 *   DHT22 DATA -> GPIO 15
 *   Relay IN   -> GPIO 26
 *
 * Kontrak backend Chandra:
 *   POST /api/telemetry
 *   {"temperature":29.4,"humidity":72.1,"fan_status":"ON"}
 */

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <DHTesp.h>
#include <cstring>

// -------------------- KONFIGURASI --------------------
// Wokwi online: gunakan jaringan virtual Wokwi-GUEST.
// Untuk perangkat fisik, ganti SSID dan password sesuai Wi-Fi.
const char* WIFI_SSID = "Wokwi-GUEST";
const char* WIFI_PASSWORD = "";

// Ganti dengan URL HTTPS publik dari tunnel yang meneruskan ke
// http://127.0.0.1:5000. Jangan gunakan localhost/127.0.0.1 di sini.
const char* API_URL = "https://GANTI-DENGAN-URL-TUNNEL/api/telemetry";

constexpr int DHT_PIN = 15;
constexpr int RELAY_PIN = 26;

// Mengikuti asumsi rangkaian Hindi: HIGH mengaktifkan relay.
// Jika modul relay yang dipakai aktif-LOW, tukar kedua nilai ini.
constexpr int RELAY_ON = HIGH;
constexpr int RELAY_OFF = LOW;

constexpr float TEMP_ON = 30.0f;
constexpr float TEMP_OFF = 28.0f;
constexpr unsigned long SAMPLE_INTERVAL_MS = 10000UL;
constexpr unsigned long WIFI_RETRY_INTERVAL_MS = 5000UL;
constexpr unsigned long HTTP_TIMEOUT_MS = 8000UL;

DHTesp dhtSensor;
bool fanStatus = false;
unsigned long lastSampleMs = 0;
unsigned long lastWifiAttemptMs = 0;
bool firstSample = true;

// -------------------- KONEKSI WI-FI --------------------
void connectWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;

  Serial.print("[WiFi] Menghubungkan ke ");
  Serial.println(WIFI_SSID);

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  const unsigned long started = millis();
  while (WiFi.status() != WL_CONNECTED &&
         millis() - started < 15000UL) {
    delay(250);
    Serial.print(".");
  }
  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("[WiFi] Terhubung. IP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("[WiFi] Belum terhubung. Akan dicoba kembali.");
  }
}

// -------------------- KENDALI AKTUATOR --------------------
void updateFan(float temperature) {
  // Hysteresis: status dipertahankan pada rentang >28 dan <30.
  if (temperature >= TEMP_ON) {
    fanStatus = true;
  } else if (temperature <= TEMP_OFF) {
    fanStatus = false;
  }

  digitalWrite(RELAY_PIN, fanStatus ? RELAY_ON : RELAY_OFF);
}

// -------------------- KIRIM TELEMETRY --------------------
void sendTelemetry(float temperature, float humidity) {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[HTTP] Data tidak dikirim: Wi-Fi belum terhubung.");
    return;
  }

  String url = String(API_URL);
  if (url.indexOf("GANTI-DENGAN-URL-TUNNEL") >= 0) {
    Serial.println("[HTTP] API_URL belum dikonfigurasi. Data hanya tampil di Serial.");
    return;
  }

  // JSON disamakan dengan validasi app.py milik Chandra.
  char payload[160];
  snprintf(payload, sizeof(payload),
           "{\"temperature\":%.1f,\"humidity\":%.1f,\"fan_status\":\"%s\"}",
           temperature, humidity, fanStatus ? "ON" : "OFF");

  WiFiClientSecure secureClient;
  // Untuk simulasi kelas dengan URL tunnel HTTPS. Ini menonaktifkan
  // verifikasi sertifikat; jangan digunakan sebagai konfigurasi produksi.
  secureClient.setInsecure();

  HTTPClient http;
  http.setTimeout(HTTP_TIMEOUT_MS);

  Serial.print("[HTTP] POST ");
  Serial.println(url);
  Serial.print("[HTTP] JSON: ");
  Serial.println(payload);

  if (!http.begin(secureClient, url)) {
    Serial.println("[HTTP] Gagal memulai koneksi HTTP.");
    return;
  }

  http.addHeader("Content-Type", "application/json");
  const int responseCode = http.POST((uint8_t*)payload, strlen(payload));

  if (responseCode > 0) {
    Serial.print("[HTTP] Status: ");
    Serial.println(responseCode);
    Serial.print("[HTTP] Respons: ");
    Serial.println(http.getString());

    if (responseCode == 201) {
      Serial.println("[HTTP] Telemetry berhasil diterima backend.");
    } else {
      Serial.println("[HTTP] Backend merespons, periksa status dan validasi.");
    }
  } else {
    Serial.print("[HTTP] Pengiriman gagal: ");
    Serial.println(http.errorToString(responseCode));
  }

  http.end();
}

// -------------------- SETUP --------------------
void setup() {
  Serial.begin(115200);
  delay(500);

  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, RELAY_OFF);

  dhtSensor.setup(DHT_PIN, DHTesp::DHT22);

  Serial.println();
  Serial.println("========================================");
  Serial.println("TK2 TIOT - KELOMPOK 4");
  Serial.println("Monitoring Suhu dan Kelembapan Ruangan");
  Serial.println("ESP32 + DHT22 + Relay + Flask API");
  Serial.println("========================================");

  connectWiFi();
  lastSampleMs = millis();
}

// -------------------- LOOP --------------------
void loop() {
  const unsigned long now = millis();

  // Coba sambungkan ulang Wi-Fi secara berkala tanpa menahan loop lama.
  if (WiFi.status() != WL_CONNECTED &&
      now - lastWifiAttemptMs >= WIFI_RETRY_INTERVAL_MS) {
    lastWifiAttemptMs = now;
    connectWiFi();
  }

  if (!firstSample && now - lastSampleMs < SAMPLE_INTERVAL_MS) {
    delay(20);
    return;
  }

  firstSample = false;
  lastSampleMs = millis();

  TempAndHumidity data = dhtSensor.getTempAndHumidity();
  const float temperature = data.temperature;
  const float humidity = data.humidity;

  if (isnan(temperature) || isnan(humidity)) {
    Serial.println("[DHT22] Gagal membaca sensor. Data tidak dikirim.");
    return;
  }

  updateFan(temperature);

  Serial.println("----------------------------------------");
  Serial.print("Suhu       : ");
  Serial.print(temperature, 1);
  Serial.println(" °C");

  Serial.print("Kelembapan : ");
  Serial.print(humidity, 1);
  Serial.println(" %RH");

  Serial.print("Kipas      : ");
  Serial.println(fanStatus ? "ON" : "OFF");

  sendTelemetry(temperature, humidity);
}
