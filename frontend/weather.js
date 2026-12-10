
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
// API HEADERS
// ======================================

const authHeaders = {
  "Authorization": `Bearer ${authToken}`
};


// ======================================
// WEATHER CODE TO TEXT
// ======================================

function weatherCodeToText(code) {
  if (code === 0) return "Clear";
  if (code <= 3) return "Cloudy";
  if (code <= 48) return "Fog";
  if (code <= 67) return "Rain";
  if (code <= 77) return "Snow";
  if (code <= 82) return "Showers";
  return "Storm";
}


// ======================================
// WEATHER CODE TO ICON
// ======================================

function weatherCodeToIcon(code) {
  if (code === 0) return "☀️";
  if (code <= 3) return "☁️";
  if (code <= 48) return "🌫️";
  if (code <= 67) return "🌧️";
  if (code <= 77) return "❄️";
  if (code <= 82) return "🌦️";
  return "⛈️";
}


// ======================================
// WIND DIRECTION
// ======================================

function windDirectionToCompass(degrees) {
  const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const index = Math.round(degrees / 45) % 8;
  return directions[index];
}


// ======================================
// LOAD WEATHER INFORMATION
// ======================================

async function loadWeatherPage(bridgeId) {

  try {

    const response = await fetch(
      `${API_BASE}/api/bridges/${bridgeId}/weather`,
      {
        headers: authHeaders
      }
    );

    if (!response.ok) {
      throw new Error("Could not load weather information.");
    }

    const weather = await response.json();

    if (weather.error) {

      document.getElementById("hourly-row").textContent =
        "No weather data available.";

      return;

    }


    // HOURLY FORECAST

    const hourlyRow = document.getElementById("hourly-row");

    hourlyRow.innerHTML = "";

    const now = new Date();

    const currentHourIndex = weather.hourly.time.findIndex((t) => {

      const time = new Date(t);

      return (
        time.getDate() === now.getDate() &&
        time.getHours() >= now.getHours()
      );

    });


    if (currentHourIndex === -1) {

      hourlyRow.textContent = "No hourly weather data available.";

    } else {

      for (
        let i = currentHourIndex;
        i < currentHourIndex + 12 &&
        i < weather.hourly.time.length;
        i++
      ) {

        const time = new Date(weather.hourly.time[i]);

        const temp = Math.round(
          weather.hourly.temperature_2m[i]
        );

        const windSpeed = Math.round(
          weather.hourly.wind_speed_10m[i]
        );

        const windDir = windDirectionToCompass(
          weather.hourly.wind_direction_10m[i]
        );

        const desc = weatherCodeToText(
          weather.hourly.weather_code[i]
        );

        const icon = weatherCodeToIcon(
          weather.hourly.weather_code[i]
        );

        const item = document.createElement("div");

        item.className = "hourly-item";

        item.innerHTML = `
          <div class="hourly-time">${time.toLocaleTimeString([], { hour: "2-digit" })}</div>
          <div class="hourly-icon">${icon}</div>
          <div class="hourly-temp">${temp}°</div>
          <div class="hourly-desc">${desc}</div>
          <div class="hourly-wind">${windSpeed}km/h ${windDir}</div>
        `;

        hourlyRow.appendChild(item);

      }

    }


    // DAILY FORECAST

    const dailyList = document.getElementById("daily-list");

    dailyList.innerHTML = "";

    for (
      let i = 1;
      i <= 3 && i < weather.daily.time.length;
      i++
    ) {

      const dayLabel = new Date(
        weather.daily.time[i]
      ).toLocaleDateString([], {
        weekday: "long",
      });

      const icon = weatherCodeToIcon(
        weather.daily.weather_code[i]
      );

      const row = document.createElement("div");

      row.className = "manage-row";

      row.innerHTML = `
        <div>
          <div class="manage-row-title">${icon} ${dayLabel}</div>
          <div class="manage-row-sub">${weatherCodeToText(weather.daily.weather_code[i])} · ${weather.daily.precipitation_probability_max[i]}% rain</div>
        </div>
        <div class="manage-row-title">${Math.round(weather.daily.temperature_2m_max[i])}° / ${Math.round(weather.daily.temperature_2m_min[i])}°</div>
      `;

      dailyList.appendChild(row);

    }

  } catch (error) {

    console.error("Weather loading error:", error);

    document.getElementById("hourly-row").textContent =
      "Unable to load weather information.";

  }

}


// ======================================
// LOAD BRIDGES INTO DROPDOWN
// ======================================

async function loadBridgesIntoSelect() {

  try {

    const response = await fetch(
      `${API_BASE}/api/bridges`,
      {
        headers: authHeaders
      }
    );

    if (!response.ok) {
      throw new Error("Could not load bridges.");
    }

    const bridges = await response.json();

    const select = document.getElementById("bridge-select");

    select.innerHTML = "";

    bridges.forEach((bridge) => {

      const option = document.createElement("option");

      option.value = bridge.id;

      option.textContent = bridge.name;

      select.appendChild(option);

    });


    if (bridges.length > 0) {

      select.value = bridges[0].id;

      loadWeatherPage(bridges[0].id);

    }

    select.addEventListener("change", () => {

      if (select.value) {

        loadWeatherPage(select.value);

      }

    });

  } catch (error) {

    console.error("Bridge loading error:", error);

    document.getElementById("hourly-row").textContent =
      "Unable to load bridge information.";

  }

}


// ======================================
// INITIALISE WEATHER PAGE
// ======================================

loadBridgesIntoSelect();
