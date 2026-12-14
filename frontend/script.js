
// ======================================
// AUTHENTICATION
// ======================================

const loggedInUser = JSON.parse(
  localStorage.getItem("bridgeguard_user")
);

const authToken = localStorage.getItem("bridgeguard_token");

if (!loggedInUser || !authToken) {
  window.location.href = "login.html?reason=notloggedin";
}


// ======================================
// API CONFIGURATION
// ======================================

const API_BASE = "https://safebridge-api.onrender.com";

const authHeaders = {
  "Authorization": `Bearer ${authToken}`
};

let currentBridgeId = null;
let currentBridge = null;
let waterChart = null;


// ======================================
// LOAD BRIDGES
// ======================================

async function loadBridges() {

  try {

    const response = await fetch(`${API_BASE}/api/bridges`, {
      headers: authHeaders
    });

    if (!response.ok) {
      throw new Error("Could not load bridges.");
    }

    const bridges = await response.json();

    const select = document.getElementById("bridge-select");

    select.innerHTML = "";

    if (bridges.length === 0) {

      select.innerHTML = `
        <option value="">No bridges available</option>
      `;

      document.getElementById("bridge-name").textContent =
        "No bridges available";

      resetDashboardFields();

      return;
    }

    bridges.forEach((bridge) => {

      const option = document.createElement("option");

      option.value = bridge.id;

      option.textContent = `${bridge.name} (${bridge.code})`;

      select.appendChild(option);

    });

    const params = new URLSearchParams(window.location.search);

    const requestedBridgeId = params.get("bridge");

    const initialBridge = requestedBridgeId
      ? bridges.find((b) => b.id == requestedBridgeId)
      : bridges[0];

    if (initialBridge) {

      select.value = initialBridge.id;

      loadBridgeDetails(initialBridge);

      await loadReadings(initialBridge.id);

    }

    select.addEventListener("change", () => {

      const selected = bridges.find(
        (b) => b.id == select.value,
      );

      if (selected) {

        loadBridgeDetails(selected);

        loadReadings(selected.id);

      }

    });

  } catch (error) {

    console.error("Bridge loading error:", error);

    document.getElementById("bridge-name").textContent =
      "Unable to load bridges";

    resetDashboardFields();

  }

}


// ======================================
// DISPLAY BRIDGE INFORMATION
// ======================================

function loadBridgeDetails(bridge) {

  currentBridgeId = bridge.id;

  currentBridge = bridge;

  document.getElementById("bridge-name").textContent =
    bridge.name.toUpperCase();

  document.getElementById("bridge-location").textContent =
    bridge.location || "Location unavailable";

  document.getElementById("bridge-code").textContent =
    bridge.code || "";

  resetDashboardFields();

}


// ======================================
// LOAD SENSOR READINGS
// ======================================

async function loadReadings(bridgeId) {

  if (!bridgeId) return;

  try {

    const response = await fetch(
      `${API_BASE}/api/bridges/${bridgeId}/readings`,
      {
        headers: authHeaders
      }
    );

    if (!response.ok) {
      throw new Error("Could not load bridge readings.");
    }

    const readings = await response.json();

    if (!Array.isArray(readings) || readings.length === 0) {

      resetDashboardFields();

      return;

    }

    const latest = readings[0];

    updateStatusCards(latest);

    updateWaterChart(readings);

  } catch (error) {

    console.error("Reading error:", error);

    resetDashboardFields();

  }

}


// ======================================
// RESET DASHBOARD
// ======================================

function resetDashboardFields() {

  document.getElementById("bridge-status").textContent =
    "NO DATA";

  document.getElementById("water-level").textContent =
    "-- cm";

  document.getElementById("buzzer-status").textContent =
    "--";

  document.getElementById("barrier-status").textContent =
    "--";

  document.getElementById("last-updated").textContent =
    "Last updated: --";

  updateStatusClass(
    document.getElementById("bridge-status"),
    "status-neutral",
  );

  updateStatusClass(
    document.getElementById("buzzer-status"),
    "status-neutral",
  );

  updateStatusClass(
    document.getElementById("barrier-status"),
    "status-neutral",
  );

  createEmptyWaterChart();

}


// ======================================
// STATUS COLOUR CLASSES
// ======================================

function updateStatusClass(element, className) {

  if (!element) return;

  element.classList.remove(
    "status-safe",
    "status-danger",
    "status-warning",
    "status-neutral",
    "status-on",
    "status-off",
  );

  element.classList.add(className);

}


// ======================================
// UPDATE STATUS BOXES
// ======================================

function updateStatusCards(reading) {

  if (!currentBridge) return;

  const waterDistance = parseFloat(
    reading.water_level_cm,
  );

  const warningThreshold = parseFloat(
    currentBridge.warning_threshold_cm,
  );

  const dangerThreshold = parseFloat(
    currentBridge.danger_threshold_cm,
  );

  const bridgeStatusElement =
    document.getElementById("bridge-status");

  const waterElement =
    document.getElementById("water-level");

  const buzzerElement =
    document.getElementById("buzzer-status");

  const barrierElement =
    document.getElementById("barrier-status");


  // WATER DISTANCE

  if (!Number.isFinite(waterDistance) || waterDistance < 0) {

    waterElement.textContent = "No reading";

  } else {

    waterElement.textContent =
      `${waterDistance} cm`;

  }


  // BRIDGE STATUS

  if (!Number.isFinite(waterDistance) || waterDistance < 0) {

    bridgeStatusElement.textContent = "NO DATA";

    updateStatusClass(
      bridgeStatusElement,
      "status-neutral",
    );

  } else if (
    Number.isFinite(dangerThreshold) &&
    waterDistance <= dangerThreshold
  ) {

    bridgeStatusElement.textContent = "DANGER";

    updateStatusClass(
      bridgeStatusElement,
      "status-danger",
    );

  } else if (
    Number.isFinite(warningThreshold) &&
    waterDistance <= warningThreshold
  ) {

    bridgeStatusElement.textContent = "WARNING";

    updateStatusClass(
      bridgeStatusElement,
      "status-warning",
    );

  } else {

    bridgeStatusElement.textContent = "SAFE";

    updateStatusClass(
      bridgeStatusElement,
      "status-safe",
    );

  }


  // BUZZER STATUS

  const buzzerOn =
    reading.buzzer_status === true ||
    reading.buzzer_status === 1 ||
    String(reading.buzzer_status).toLowerCase() === "true";

  buzzerElement.textContent = buzzerOn ? "ON" : "OFF";

  updateStatusClass(
    buzzerElement,
    buzzerOn ? "status-on" : "status-off",
  );


  // SINGLE BARRIER STATUS
  // true = CLOSED
  // false = OPEN

  const barrierClosed =
    reading.barrier1_status === true ||
    reading.barrier1_status === 1 ||
    String(reading.barrier1_status).toLowerCase() === "true";

  barrierElement.textContent =
    barrierClosed ? "CLOSED" : "OPEN";

  updateStatusClass(
    barrierElement,
    barrierClosed ? "status-danger" : "status-safe",
  );


  // LAST UPDATED

  document.getElementById("last-updated").textContent =
    "Last updated: " +
    new Date(reading.timestamp).toLocaleString();

}


// ======================================
// CREATE EMPTY WATER LEVEL CHART
// ======================================

function createEmptyWaterChart() {

  const canvas = document.getElementById("water-level-chart");

  if (!canvas) {
    console.error("Water level chart canvas not found.");
    return;
  }

  if (waterChart) {

    waterChart.destroy();

    waterChart = null;

  }

  const dangerThreshold = currentBridge
    ? parseFloat(currentBridge.danger_threshold_cm)
    : NaN;

  const warningThreshold = currentBridge
    ? parseFloat(currentBridge.warning_threshold_cm)
    : NaN;

  const labels = ["", "Waiting for readings", ""];

  const datasets = [

    {
      label: "Water Distance (cm)",
      data: [null, null, null],
      borderColor: "#38bdf8",
      backgroundColor: "rgba(56, 189, 248, 0.1)",
      tension: 0.3,
      fill: true,
      pointRadius: 3,
      spanGaps: false,
    },

  ];


  // DANGER THRESHOLD

  if (Number.isFinite(dangerThreshold)) {

    datasets.push({

      label: "Danger Threshold",
      data: labels.map(() => dangerThreshold),
      borderColor: "#f87171",
      borderDash: [6, 5],
      pointRadius: 0,
      fill: false,

    });

  }


  // WARNING THRESHOLD

  if (Number.isFinite(warningThreshold)) {

    datasets.push({

      label: "Warning Threshold",
      data: labels.map(() => warningThreshold),
      borderColor: "#fbbf24",
      borderDash: [6, 5],
      pointRadius: 0,
      fill: false,

    });

  }


  waterChart = new Chart(canvas, {

    type: "line",

    data: {
      labels,
      datasets,
    },

    options: getChartOptions(),

  });

}


// ======================================
// UPDATE WATER LEVEL CHART
// ======================================

function updateWaterChart(readings) {

  if (!currentBridge) return;

  if (!readings || readings.length === 0) {

    createEmptyWaterChart();

    return;

  }

  const sorted = [...readings].reverse();

  const labels = sorted.map((reading) => {

    return new Date(reading.timestamp).toLocaleTimeString(
      [],
      {
        hour: "2-digit",
        minute: "2-digit",
      },
    );

  });

  const waterData = sorted.map((reading) => {

    const value = parseFloat(reading.water_level_cm);

    return Number.isFinite(value) && value >= 0
      ? value
      : null;

  });

  const dangerThreshold = parseFloat(
    currentBridge.danger_threshold_cm,
  );

  const warningThreshold = parseFloat(
    currentBridge.warning_threshold_cm,
  );

  const datasets = [

    {
      label: "Water Distance (cm)",
      data: waterData,
      borderColor: "#38bdf8",
      backgroundColor: "rgba(56, 189, 248, 0.1)",
      tension: 0.3,
      fill: true,
      pointRadius: 3,
      pointHoverRadius: 6,
    },

  ];


  if (Number.isFinite(dangerThreshold)) {

    datasets.push({

      label: "Danger Threshold",
      data: labels.map(() => dangerThreshold),
      borderColor: "#f87171",
      borderDash: [6, 5],
      pointRadius: 0,
      fill: false,

    });

  }


  if (Number.isFinite(warningThreshold)) {

    datasets.push({

      label: "Warning Threshold",
      data: labels.map(() => warningThreshold),
      borderColor: "#fbbf24",
      borderDash: [6, 5],
      pointRadius: 0,
      fill: false,

    });

  }


  if (waterChart) {

    waterChart.destroy();

    waterChart = null;

  }

  const canvas = document.getElementById("water-level-chart");

  if (!canvas) return;

  waterChart = new Chart(canvas, {

    type: "line",

    data: {
      labels,
      datasets,
    },

    options: getChartOptions(),

  });

}


// ======================================
// CHART OPTIONS
// ======================================

function getChartOptions() {

  const textColor = getComputedStyle(document.body)
    .getPropertyValue("--text-secondary")
    .trim() || "#999999";

  return {

    responsive: true,

    maintainAspectRatio: false,

    interaction: {

      intersect: false,

      mode: "index",

    },

    plugins: {

      legend: {

        display: true,

        position: "top",

        labels: {

          usePointStyle: true,

          color: textColor,

        },

      },

    },

    scales: {

      x: {

        display: true,

        ticks: {

          color: textColor,

        },

        grid: {

          display: true,

          color: "rgba(150, 150, 150, 0.08)",

        },

      },

      y: {

        display: true,

        beginAtZero: true,

        min: 0,

        max: 405,

        title: {

          display: true,

          text: "Distance (cm)",

          color: textColor,

        },

        ticks: {

          color: textColor,

          stepSize: 50,

        },

        grid: {

          display: true,

          color: "rgba(150, 150, 150, 0.08)",

        },

      },

    },

  };

}


// ======================================
// INITIALISE DASHBOARD
// ======================================

async function initDashboard() {

  createEmptyWaterChart();

  await loadBridges();

}


// Start dashboard

initDashboard();


// ======================================
// AUTOMATIC DATA REFRESH
// ======================================

setInterval(() => {

  if (currentBridgeId) {

    loadReadings(currentBridgeId);

  }

}, 5000);
