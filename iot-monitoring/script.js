"use strict";

// Sesuaikan alamat ini dengan host dan port Flask dari anggota backend.
const API_BASE_URL = "http://127.0.0.1:5000";
const POLL_INTERVAL_MS = 10_000;
const HISTORY_LIMIT = 20;
const ROWS_PER_PAGE = 10;

const elements = {
  connectionPill: document.getElementById("connection-pill"),
  connectionLabel: document.getElementById("connection-label"),
  monitoringLive: document.getElementById("monitoring-live"),
  lastUpdated: document.getElementById("last-updated"),
  backendStatus: document.getElementById("backend-status"),
  sensorStatus: document.getElementById("sensor-status"),
  sensorUpdated: document.getElementById("sensor-updated"),
  errorBanner: document.getElementById("error-banner"),
  errorMessage: document.getElementById("error-message"),
  latestTemperature: document.getElementById("latest-temperature"),
  latestHumidity: document.getElementById("latest-humidity"),
  latestFan: document.getElementById("latest-fan"),
  historyCount: document.getElementById("history-count"),
  minTemperature: document.getElementById("min-temperature"),
  maxTemperature: document.getElementById("max-temperature"),
  averageTemperature: document.getElementById("average-temperature"),
  averageHumidity: document.getElementById("average-humidity"),
  historyBody: document.getElementById("history-body"),
  pageSummary: document.getElementById("page-summary"),
  pageNumber: document.getElementById("page-number"),
  temperatureChartEmpty: document.getElementById("temperature-chart-empty"),
  humidityChartEmpty: document.getElementById("humidity-chart-empty"),
  previousPage: document.getElementById("previous-page"),
  nextPage: document.getElementById("next-page")
};

let historyRows = [];
let currentPage = 1;
let temperatureChart;
let humidityChart;
let requestInProgress = false;
let hasValidSnapshot = false;

function finiteNumber(value, fieldName) {
  if (value === null || value === undefined || value === "") {
    throw new Error(`Field "${fieldName}" tidak berisi angka.`);
  }

  const number = Number(value);
  if (!Number.isFinite(number)) {
    throw new Error(`Field "${fieldName}" bukan angka yang valid.`);
  }
  return number;
}

function normalizeFanStatus(value) {
  if (typeof value !== "string") {
    throw new Error('Field "fan_status" harus berupa teks ON atau OFF.');
  }

  const status = value.trim().toUpperCase();
  if (status !== "ON" && status !== "OFF") {
    throw new Error(`Status kipas "${value}" tidak dikenali; gunakan ON atau OFF.`);
  }
  return status;
}

function normalizeTimestamp(value) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error('Field "timestamp" tidak tersedia pada data sensor.');
  }

  const timestamp = value.trim();
  const parsed = new Date(timestamp.includes("T") ? timestamp : timestamp.replace(" ", "T"));
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Format timestamp "${timestamp}" tidak dapat dibaca.`);
  }
  return { raw: timestamp, date: parsed };
}

function normalizeRecord(record) {
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    throw new Error("Setiap data sensor harus berupa objek JSON.");
  }

  const timestamp = normalizeTimestamp(record.timestamp);
  return {
    temperature: finiteNumber(record.temperature, "temperature"),
    humidity: finiteNumber(record.humidity, "humidity"),
    fanStatus: normalizeFanStatus(record.fan_status),
    timestamp: timestamp.raw,
    date: timestamp.date
  };
}

function normalizeLatestPayload(payload) {
  const hasDataEnvelope = payload &&
    typeof payload === "object" &&
    !Array.isArray(payload) &&
    Object.prototype.hasOwnProperty.call(payload, "data");
  const record = hasDataEnvelope ? payload.data : payload;
  return record === null ? null : normalizeRecord(record);
}

function normalizeHistoryPayload(payload) {
  let records;
  if (Array.isArray(payload)) {
    records = payload;
  } else if (payload && Array.isArray(payload.history)) {
    records = payload.history;
  } else if (payload && Array.isArray(payload.data)) {
    records = payload.data;
  } else {
    throw new Error("Respons riwayat harus berupa array atau memiliki array pada field history/data.");
  }

  return records.map(normalizeRecord).sort((a, b) => b.date - a.date);
}

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error(`Server mengembalikan HTTP ${response.status} untuk ${url}.`);
  }

  try {
    return await response.json();
  } catch {
    throw new Error(`Respons dari ${url} bukan JSON yang valid.`);
  }
}

function setConnection(state, label) {
  elements.connectionPill.dataset.state = state;
  elements.monitoringLive.dataset.state = state;
  elements.connectionLabel.textContent = label;
}

function showError(message) {
  elements.errorMessage.textContent = message;
  elements.errorBanner.hidden = false;
  setConnection("error", "Koneksi bermasalah");
}

function clearError() {
  elements.errorBanner.hidden = true;
  elements.errorMessage.textContent = "";
  setConnection("connected", "Terhubung");
}

function formatValue(value, digits = 1) {
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(value);
}

function formatTimestamp(date) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  }).format(date);
}

function formatChartTimestamp(date) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

function calculateStatistics(records) {
  if (records.length === 0) {
    return null;
  }

  const temperatures = records.map((record) => record.temperature);
  const humidity = records.map((record) => record.humidity);
  return {
    minimumTemperature: Math.min(...temperatures),
    maximumTemperature: Math.max(...temperatures),
    averageTemperature: temperatures.reduce((sum, value) => sum + value, 0) / temperatures.length,
    averageHumidity: humidity.reduce((sum, value) => sum + value, 0) / humidity.length
  };
}

function updateStatistics(records) {
  const stats = calculateStatistics(records);
  elements.historyCount.textContent = String(records.length);
  if (!stats) {
    elements.minTemperature.textContent = "--";
    elements.maxTemperature.textContent = "--";
    elements.averageTemperature.textContent = "--";
    elements.averageHumidity.textContent = "--";
    return;
  }

  elements.minTemperature.textContent = formatValue(stats.minimumTemperature);
  elements.maxTemperature.textContent = formatValue(stats.maximumTemperature);
  elements.averageTemperature.textContent = formatValue(stats.averageTemperature);
  elements.averageHumidity.textContent = formatValue(stats.averageHumidity);
}

function makeChartOptions(color, fillColor) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { intersect: false, mode: "index" },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "#1e1e1e",
        borderColor: "#2c2c2e",
        borderWidth: 1,
        padding: 10,
        titleFont: { family: "Inter", size: 10, weight: "600" },
        bodyFont: { family: "Inter", size: 10 },
        displayColors: false
      }
    },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: {
          color: "#98989d",
          maxTicksLimit: 5,
          maxRotation: 0,
          font: { family: "Inter", size: 9 }
        }
      },
      y: {
        border: { display: false, dash: [3, 4] },
        grid: { color: "#2c2c2e" },
        ticks: {
          color: "#98989d",
          maxTicksLimit: 5,
          font: { family: "Inter", size: 9 }
        }
      }
    },
    elements: {
      line: { borderWidth: 2, tension: 0.35 },
      point: { radius: 2, hoverRadius: 4, backgroundColor: "#121212", borderWidth: 2 }
    },
    datasets: {
      line: { fill: true }
    }
  };
}

function updateChart(chart, records, valueKey, label, color, fillColor) {
  const orderedRecords = [...records].sort((a, b) => a.date - b.date);
  const options = makeChartOptions();
  const canvasId = valueKey === "temperature" ? "temperature-chart" : "humidity-chart";
  const canvas = document.getElementById(canvasId);
  const context = canvas.getContext("2d");
  const fillGradient = context.createLinearGradient(0, 0, 0, 210);
  fillGradient.addColorStop(0, fillColor);
  fillGradient.addColorStop(0.6, "rgba(50, 215, 75, 0.10)");
  fillGradient.addColorStop(1, "rgba(50, 215, 75, 0)");
  const data = {
    labels: orderedRecords.map((record) => formatChartTimestamp(record.date)),
    datasets: [{
      label,
      data: orderedRecords.map((record) => record[valueKey]),
      borderColor: color,
      backgroundColor: fillGradient,
      pointBorderColor: color,
      fill: true
    }]
  };

  if (chart) {
    chart.data = data;
    chart.update();
    return chart;
  }

  return new Chart(canvas, {
    type: "line",
    data,
    options
  });
}

function renderCharts(records) {
  if (typeof Chart === "undefined") {
    elements.temperatureChartEmpty.textContent = "Chart.js tidak dapat dimuat.";
    elements.humidityChartEmpty.textContent = "Chart.js tidak dapat dimuat.";
    elements.temperatureChartEmpty.hidden = false;
    elements.humidityChartEmpty.hidden = false;
    return;
  }

  elements.temperatureChartEmpty.textContent = "Belum ada riwayat sensor.";
  elements.humidityChartEmpty.textContent = "Belum ada riwayat sensor.";
  elements.temperatureChartEmpty.hidden = records.length > 0;
  elements.humidityChartEmpty.hidden = records.length > 0;
  temperatureChart = updateChart(
    temperatureChart,
    records,
    "temperature",
    "Suhu",
    "#00e5ff",
    "rgba(0, 229, 255, 0.24)"
  );
  humidityChart = updateChart(
    humidityChart,
    records,
    "humidity",
    "Kelembapan",
    "#32d74b",
    "rgba(50, 215, 75, 0.22)"
  );
}

function renderHistory(records) {
  const pageCount = Math.max(1, Math.ceil(records.length / ROWS_PER_PAGE));
  currentPage = Math.min(currentPage, pageCount);
  const start = (currentPage - 1) * ROWS_PER_PAGE;
  const pageRows = records.slice(start, start + ROWS_PER_PAGE);
  elements.historyBody.replaceChildren();

  if (records.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 5;
    cell.className = "empty-row";
    cell.textContent = "Belum ada riwayat pengukuran dari backend.";
    row.append(cell);
    elements.historyBody.append(row);
  } else {
    pageRows.forEach((record, index) => {
      const row = document.createElement("tr");
      const values = [
        String(start + index + 1),
        formatTimestamp(record.date),
        `${formatValue(record.temperature)} °C`,
        `${formatValue(record.humidity)} %`
      ];

      values.forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.append(cell);
      });

      const fanCell = document.createElement("td");
      const badge = document.createElement("span");
      badge.className = `fan-badge ${record.fanStatus.toLowerCase()}`;
      badge.textContent = record.fanStatus;
      fanCell.append(badge);
      row.append(fanCell);
      elements.historyBody.append(row);
    });
  }

  elements.pageNumber.textContent = `${currentPage} / ${pageCount}`;
  elements.pageSummary.textContent = records.length
    ? `Menampilkan ${start + 1}–${Math.min(start + ROWS_PER_PAGE, records.length)} dari ${records.length} data`
    : "Belum ada data";
  elements.previousPage.disabled = currentPage <= 1;
  elements.nextPage.disabled = currentPage >= pageCount;
}

function renderDashboard(latest, records) {
  const measurementTime = latest ? formatTimestamp(latest.date) : "Belum ada data";
  elements.latestTemperature.textContent = latest ? formatValue(latest.temperature) : "--";
  elements.latestHumidity.textContent = latest ? formatValue(latest.humidity) : "--";
  elements.latestFan.textContent = latest ? latest.fanStatus : "--";
  elements.latestFan.classList.toggle("fan-on", Boolean(latest && latest.fanStatus === "ON"));
  elements.latestFan.classList.toggle("fan-off", Boolean(latest && latest.fanStatus === "OFF"));
  elements.lastUpdated.textContent = measurementTime;
  elements.backendStatus.textContent = "Terhubung";
  elements.backendStatus.dataset.state = "connected";
  elements.sensorStatus.textContent = latest ? "Data diterima" : "Menunggu data sensor";
  elements.sensorStatus.dataset.state = latest ? "connected" : "loading";
  elements.sensorUpdated.textContent = measurementTime;

  hasValidSnapshot = Boolean(latest) || records.length > 0;
  historyRows = records;
  currentPage = 1;
  updateStatistics(historyRows);
  renderCharts(historyRows);
  renderHistory(historyRows);
}

async function refreshDashboard() {
  if (requestInProgress) {
    return;
  }
  requestInProgress = true;

  try {
    const [latestPayload, historyPayload] = await Promise.all([
      fetchJson(`${API_BASE_URL}/api/latest`),
      fetchJson(`${API_BASE_URL}/api/history?limit=${HISTORY_LIMIT}`)
    ]);

    // Validate both responses before changing the displayed snapshot.
    const latest = normalizeLatestPayload(latestPayload);
    const records = normalizeHistoryPayload(historyPayload);
    renderDashboard(latest, records);
    clearError();
  } catch (error) {
    const detail = error instanceof TypeError && error.message === "Failed to fetch"
      ? `API tidak dapat diakses. Pastikan Flask aktif di ${API_BASE_URL} dan CORS mengizinkan asal dashboard.`
      : error.message;
    elements.backendStatus.textContent = "Koneksi atau respons bermasalah";
    elements.backendStatus.dataset.state = "error";
    elements.sensorStatus.textContent = hasValidSnapshot
      ? "Menampilkan data terakhir yang valid"
      : "Belum ada data valid";
    elements.sensorStatus.dataset.state = "error";
    showError(`${detail} Data lama dipertahankan; dashboard belum menerima pembaruan baru.`);
  } finally {
    requestInProgress = false;
  }
}

elements.previousPage.addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage -= 1;
    renderHistory(historyRows);
  }
});

elements.nextPage.addEventListener("click", () => {
  const pageCount = Math.max(1, Math.ceil(historyRows.length / ROWS_PER_PAGE));
  if (currentPage < pageCount) {
    currentPage += 1;
    renderHistory(historyRows);
  }
});

setConnection("loading", "Menunggu data");
refreshDashboard();
window.setInterval(refreshDashboard, POLL_INTERVAL_MS);
