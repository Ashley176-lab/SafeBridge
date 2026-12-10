
const API_BASE = "https://safebridge-api.onrender.com";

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
// LOAD ALERTS
// ======================================

async function loadAlerts() {

  try {

    const response = await fetch(`${API_BASE}/api/alerts`, {
      headers: {
        "Authorization": `Bearer ${authToken}`
      }
    });

    if (!response.ok) {
      throw new Error("Could not load alerts.");
    }

    const alerts = await response.json();

    const listBox = document.getElementById("alerts-list");

    listBox.innerHTML = "";

    if (alerts.length === 0) {

      listBox.innerHTML = `
        <div class="manage-row-sub">No alerts yet.</div>
      `;

      return;
    }

    alerts.forEach((alert) => {

      const row = document.createElement("div");

      row.className = "alert-row";

      const isDanger = alert.severity === "danger";

      const iconColor = isDanger ? "#f87171" : "#fbbf24";

      row.innerHTML = `
        <span class="alert-icon" style="color: ${iconColor};">&#9888;</span>
        <div class="alert-text">
          <div class="alert-message">${alert.message}</div>
          <div class="alert-sub">${alert.bridge_name} (${alert.bridge_code})</div>
        </div>
        <div class="alert-time">${new Date(alert.timestamp).toLocaleString()}</div>
      `;

      listBox.appendChild(row);

    });

  } catch (error) {

    console.error("Alerts loading error:", error);

  }

}


// ======================================
// INITIALISE PAGE
// ======================================

loadAlerts();
