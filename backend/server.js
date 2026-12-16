require("dotenv").config();

const express = require("express");
const { Pool } = require("pg");
const bcrypt = require("bcrypt");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const mqtt = require("mqtt");

const app = express();
const PORT = process.env.PORT || 3000;

// ======================================
// MIDDLEWARE
// ======================================

app.use(cors({
  origin: "https://safebridge-frontend.onrender.com"
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ======================================
// DATABASE CONNECTION
// ======================================

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
});

// ======================================
// AUTHENTICATION MIDDLEWARE
// ======================================

async function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];

  console.log(
    "Authorization header received:",
    authHeader ? "YES" : "NO"
  );

  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      error: "Access denied. Please log in.",
    });
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    const result = await pool.query(
      `SELECT id, role, is_active
       FROM users
       WHERE id = $1`,
      [decoded.userId]
    );

    if (
      result.rows.length === 0 ||
      !result.rows[0].is_active
    ) {
      return res.status(401).json({
        error: "Your account is inactive or no longer exists.",
      });
    }

    req.user = {
      id: result.rows[0].id,
      role: result.rows[0].role,
    };

    next();
  } catch (error) {
    console.error("Authentication error:", error);

    return res.status(403).json({
      error: "Invalid or expired authentication token.",
    });
  }
}

// ======================================
// ROLE AUTHORISATION
// ======================================

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: "You do not have permission to perform this action.",
      });
    }

    next();
  };
}

// ======================================
// HOME ROUTE
// ======================================

app.get("/", (req, res) => {
  res.send("SafeBridge backend is running");
});

// ======================================
// BRIDGE ROUTES
// ======================================

app.get(
  "/api/bridges",
  authenticateToken,
  authorizeRoles("admin", "staff", "civilian"),
  async (req, res) => {
    try {
      const result = await pool.query(
        "SELECT * FROM bridges WHERE is_active = true"
      );

      res.json(result.rows);
    } catch (err) {
      console.error(err);

      res.status(500).json({
        error: "Something went wrong fetching bridges",
      });
    }
  }
);

app.get(
  "/api/bridges/:id/readings",
  authenticateToken,
  authorizeRoles("admin", "staff", "civilian"),
  async (req, res) => {
    try {
      const bridgeId = req.params.id;

      const result = await pool.query(
        "SELECT * FROM readings WHERE bridge_id = $1 ORDER BY timestamp DESC",
        [bridgeId]
      );

      res.json(result.rows);
    } catch (err) {
      console.error(err);

      res.status(500).json({
        error: "Something went wrong fetching readings",
      });
    }
  }
);

// ======================================
// WEATHER FUNCTIONS
// ======================================

function mapOwmCodeToSyntheticCode(owmId) {
  if (owmId === 800) return 0;
  if (owmId >= 801 && owmId <= 804) return 2;
  if (owmId >= 701 && owmId <= 781) return 45;
  if (owmId >= 500 && owmId <= 531) return 61;
  if (owmId >= 600 && owmId <= 622) return 71;
  if (owmId >= 300 && owmId <= 321) return 80;
  if (owmId >= 200 && owmId <= 232) return 95;

  return 2;
}

function buildDailyFromForecastList(list) {
  const days = {};

  list.forEach((entry) => {
    const date = entry.dt_txt.split(" ")[0];

    if (!days[date]) {
      days[date] = {
        temps: [],
        codes: [],
        pops: [],
      };
    }

    days[date].temps.push(entry.main.temp);
    days[date].codes.push(entry.weather[0].id);
    days[date].pops.push(entry.pop || 0);
  });

  const dates = Object.keys(days).slice(0, 4);

  return {
    time: dates,

    temperature_2m_max: dates.map((d) =>
      Math.max(...days[d].temps)
    ),

    temperature_2m_min: dates.map((d) =>
      Math.min(...days[d].temps)
    ),

    precipitation_probability_max: dates.map((d) =>
      Math.round(Math.max(...days[d].pops) * 100)
    ),

    weather_code: dates.map((d) =>
      mapOwmCodeToSyntheticCode(
        days[d].codes[
          Math.floor(days[d].codes.length / 2)
        ]
      )
    ),
  };
}

// ======================================
// WEATHER ROUTE
// Fetches weather directly from OpenWeatherMap.
// ======================================

app.get(
  "/api/bridges/:id/weather",
  authenticateToken,
  authorizeRoles("admin", "staff", "civilian"),
  async (req, res) => {
    try {
      const bridgeId = req.params.id;

      // Get bridge coordinates from Neon
      const bridgeResult = await pool.query(
        "SELECT latitude, longitude FROM bridges WHERE id = $1",
        [bridgeId]
      );

      if (bridgeResult.rows.length === 0) {
        return res.status(404).json({
          error: "Bridge not found",
        });
      }

      const { latitude, longitude } = bridgeResult.rows[0];

      if (latitude === null || longitude === null) {
        return res.status(400).json({
          error: "This bridge has no location set",
        });
      }

      // Get OpenWeatherMap API key
      const apiKey = process.env.OPENWEATHER_API_KEY;

      if (!apiKey) {
        return res.status(500).json({
          error: "Weather API key is not configured",
        });
      }

      // OpenWeatherMap API URLs
      const currentUrl =
        `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${apiKey}&units=metric`;

      const forecastUrl =
        `https://api.openweathermap.org/data/2.5/forecast?lat=${latitude}&lon=${longitude}&appid=${apiKey}&units=metric`;

      // Fetch current weather and forecast
      const [currentResponse, forecastResponse] =
        await Promise.all([
          fetch(currentUrl),
          fetch(forecastUrl),
        ]);

      if (!currentResponse.ok || !forecastResponse.ok) {
        throw new Error(
          `Weather API returned ${currentResponse.status} / ${forecastResponse.status}`
        );
      }

      const currentData = await currentResponse.json();
      const forecastData = await forecastResponse.json();

      // Format weather data for the frontend
      const weatherData = {
        current: {
          temperature_2m: currentData.main.temp,

          weather_code: mapOwmCodeToSyntheticCode(
            currentData.weather[0].id
          ),

          wind_speed_10m: currentData.wind.speed * 3.6,
          wind_direction_10m: currentData.wind.deg,
        },

        hourly: {
          time: forecastData.list.map(
            (entry) => entry.dt_txt
          ),

          temperature_2m: forecastData.list.map(
            (entry) => entry.main.temp
          ),

          weather_code: forecastData.list.map((entry) =>
            mapOwmCodeToSyntheticCode(entry.weather[0].id)
          ),

          wind_speed_10m: forecastData.list.map(
            (entry) => entry.wind.speed * 3.6
          ),

          wind_direction_10m: forecastData.list.map(
            (entry) => entry.wind.deg
          ),
        },

        daily: buildDailyFromForecastList(
          forecastData.list
        ),
      };

      // Send weather data directly to the website
      console.log(`Fetched fresh weather for bridge ${bridgeId}`);

      return res.json(weatherData);

    } catch (err) {
      console.error("Weather fetching error:", err);

      return res.status(500).json({
        error: "Something went wrong fetching weather",
      });
    }
  }
);

// ======================================
// ADMIN BRIDGE MANAGEMENT
// ======================================

app.post(
  "/api/bridges",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const body = req.body || {};

      const {
        code,
        name,
        location,
        warning_threshold_cm,
        danger_threshold_cm,
        vibration_threshold_g,
        latitude,
        longitude,
      } = body;

      if (!code || !name || !location) {
        return res.status(400).json({
          error: "Bridge code, name and location are required.",
        });
      }

      const result = await pool.query(
        `INSERT INTO bridges
          (code, name, location, warning_threshold_cm, danger_threshold_cm,
           vibration_threshold_g, latitude, longitude)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [
          code,
          name,
          location,
          warning_threshold_cm,
          danger_threshold_cm,
          vibration_threshold_g,
          latitude,
          longitude,
        ]
      );

      res.status(201).json(result.rows[0]);
    } catch (err) {
      console.error(err);

      res.status(500).json({
        error: "Something went wrong adding the bridge",
      });
    }
  }
);

app.get(
  "/api/bridges/all",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const result = await pool.query(
        "SELECT * FROM bridges ORDER BY name"
      );

      res.json(result.rows);
    } catch (err) {
      console.error(err);

      res.status(500).json({
        error: "Something went wrong fetching bridges",
      });
    }
  }
);

app.delete(
  "/api/bridges/:id",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const bridgeId = req.params.id;

      const result = await pool.query(
        "UPDATE bridges SET is_active = false WHERE id = $1 RETURNING *",
        [bridgeId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          error: "Bridge not found",
        });
      }

      res.json({
        message: "Bridge marked inactive",
        bridge: result.rows[0],
      });
    } catch (err) {
      console.error(err);

      res.status(500).json({
        error: "Something went wrong deleting the bridge",
      });
    }
  }
);

// ======================================
// SMS ALERTS (Africa's Talking)
// Sends one detailed text when the bridge status changes.
// ======================================

// Sandbox by default. For a live account, set AT_API_URL on Render to
// https://api.africastalking.com/version1/messaging
const AT_API_URL =
  process.env.AT_API_URL ||
  "https://api.sandbox.africastalking.com/version1/messaging";

function timeNow() {
  return new Date().toLocaleTimeString("en-ZA", {
    timeZone: "Africa/Johannesburg",
    hour: "2-digit",
    minute: "2-digit",
  });
}

async function sendSms(message) {
  const username = process.env.AT_USERNAME;
  const apiKey = process.env.AT_API_KEY;

  // Comma-separated list, e.g. +27821234567,+27831234567
  const recipients = (process.env.ALERT_PHONES || "")
    .split(",")
    .map((n) => n.trim())
    .filter(Boolean);

  if (!username || !apiKey || recipients.length === 0) {
    console.log("SMS not configured. Would have sent:", message);
    return;
  }

  console.log("Sending SMS to:", recipients.join(", "));
  console.log("Message text:", message);

  try {
    const res = await fetch(AT_API_URL, {
      method: "POST",
      headers: {
        apiKey: apiKey,
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        username: username,
        to: recipients.join(","),
        message: message,
      }),
    });

    const text = await res.text();

    if (res.ok) {
      console.log("SMS provider reply:", text);
    } else {
      console.error("SMS failed:", res.status, text);
    }
  } catch (err) {
    console.error("SMS error:", err.message);
  }
}

function getStatus(level, barrierClosed, thresholds) {
  if (barrierClosed) return "critical";
  if (level <= Number(thresholds.warning_threshold_cm)) return "warning";
  return "safe";
}

async function notifyStatusChange(bridge, level, previousStatus, currentStatus) {
  if (previousStatus === currentStatus) return;

  const place = bridge.location ? ` (${bridge.location})` : "";
  const time = timeNow();

  if (currentStatus === "warning" && previousStatus === "safe") {
    await sendSms(
      `SafeBridge WARNING [${time}]: Water is rising at ${bridge.name}${place}. Level: ${level}cm. The bridge may close soon. Avoid crossing if you can.`
    );
  } else if (currentStatus === "critical") {
    await sendSms(
      `SafeBridge ALERT [${time}]: ${bridge.name}${place} is CLOSED due to flooding. Level: ${level}cm. Do not cross.`
    );
  } else if (currentStatus === "safe") {
    await sendSms(
      `SafeBridge UPDATE [${time}]: ${bridge.name}${place} is back to normal and OPEN. Level: ${level}cm. Safe to cross.`
    );
  }
}

// ======================================
// SENSOR READINGS (shared logic)
// Used by both the HTTP route and the MQTT subscriber.
// ======================================

async function processReading(body) {
  try {
    const {
      bridge_id,
      water_level_cm,
      vibration_g,
      barrier1_status,
      barrier2_status,
      buzzer_status,
    } = body || {};

    const numericBridgeId = Number(bridge_id);
    const numericWaterLevel = Number(water_level_cm);

    const numericVibration =
      vibration_g === undefined || vibration_g === null
        ? null
        : Number(vibration_g);

    if (
      !Number.isInteger(numericBridgeId) ||
      numericBridgeId <= 0 ||
      water_level_cm === undefined ||
      water_level_cm === null ||
      !Number.isFinite(numericWaterLevel) ||
      numericWaterLevel < 0
    ) {
      console.log("Rejected reading: invalid bridge_id or water_level_cm.");

      return {
        status: 400,
        body: { error: "A valid bridge ID and water level are required." },
      };
    }

    if (
      numericVibration !== null &&
      (!Number.isFinite(numericVibration) || numericVibration < 0)
    ) {
      return {
        status: 400,
        body: { error: "Vibration must be a valid non-negative number." },
      };
    }

    const statusesAreBoolean = [
      barrier1_status,
      barrier2_status,
      buzzer_status,
    ].every((value) => typeof value === "boolean");

    if (!statusesAreBoolean) {
      return {
        status: 400,
        body: { error: "Barrier and buzzer statuses must be true or false." },
      };
    }

    // Last saved reading, used to detect a status change
    const previousResult = await pool.query(
      `SELECT water_level_cm, barrier1_status FROM readings
       WHERE bridge_id = $1
       ORDER BY timestamp DESC
       LIMIT 1`,
      [numericBridgeId]
    );

    const previousReading = previousResult.rows[0] || null;

    console.log("Attempting to insert reading into Neon...");

    const result = await pool.query(
      `INSERT INTO readings
        (bridge_id, water_level_cm, vibration_g, barrier1_status,
         barrier2_status, buzzer_status)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        numericBridgeId,
        numericWaterLevel,
        numericVibration,
        barrier1_status,
        barrier2_status,
        buzzer_status,
      ]
    );

    console.log("Reading successfully inserted into Neon!");
    console.log("Saved reading:", result.rows[0]);
    console.log("Checking bridge thresholds...");

    const bridgeResult = await pool.query(
      `SELECT name, location, warning_threshold_cm, danger_threshold_cm,
              vibration_threshold_g
       FROM bridges WHERE id = $1`,
      [numericBridgeId]
    );

    if (bridgeResult.rows.length === 0) {
      console.log("Warning: reading saved, but bridge thresholds were not found.");
    } else {
      const thresholds = bridgeResult.rows[0];

      // SMS: only when the status changes
      const previousStatus = previousReading
        ? getStatus(
            Number(previousReading.water_level_cm),
            previousReading.barrier1_status,
            thresholds
          )
        : "safe";

      const currentStatus = getStatus(
        numericWaterLevel,
        barrier1_status,
        thresholds
      );

      console.log("Status:", previousStatus, "->", currentStatus);

      await notifyStatusChange(
        thresholds,
        numericWaterLevel,
        previousStatus,
        currentStatus
      );

      // Alerts table
      if (numericWaterLevel <= Number(thresholds.danger_threshold_cm)) {
        console.log("Danger water-level threshold crossed. Creating alert...");

        await pool.query(
          `INSERT INTO alerts (bridge_id, alert_type, severity, value, message)
           VALUES ($1, 'water_level', 'danger', $2, $3)`,
          [
            numericBridgeId,
            numericWaterLevel,
            `Water level reached ${numericWaterLevel}cm — DANGER`,
          ]
        );

        console.log("Danger alert created.");
      } else if (
        numericWaterLevel <= Number(thresholds.warning_threshold_cm)
      ) {
        console.log("Warning water-level threshold crossed. Creating alert...");

        await pool.query(
          `INSERT INTO alerts (bridge_id, alert_type, severity, value, message)
           VALUES ($1, 'water_level', 'warning', $2, $3)`,
          [
            numericBridgeId,
            numericWaterLevel,
            `Water level reached ${numericWaterLevel}cm — WARNING`,
          ]
        );

        console.log("Warning alert created.");
      }

      if (
        numericVibration !== null &&
        numericVibration >= Number(thresholds.vibration_threshold_g)
      ) {
        console.log("Vibration threshold crossed. Creating alert...");

        await pool.query(
          `INSERT INTO alerts (bridge_id, alert_type, severity, value, message)
           VALUES ($1, 'vibration', 'warning', $2, $3)`,
          [
            numericBridgeId,
            numericVibration,
            `Elevated vibration detected: ${numericVibration}g`,
          ]
        );

        console.log("Vibration alert created.");
      }
    }

    console.log("Reading processed successfully.");

    return {
      status: 201,
      body: {
        message: "Reading saved successfully.",
        reading: result.rows[0],
      },
    };
  } catch (err) {
    console.error("READING ERROR:", err);

    return {
      status: 500,
      body: { error: "Something went wrong saving the reading." },
    };
  }
}

// POST /api/readings
// Still available for Postman / curl testing.

app.post("/api/readings", async (req, res) => {
  console.log("\n========== READING RECEIVED OVER HTTP ==========");
  console.log("Request body:", req.body);

  const out = await processReading(req.body);

  console.log("================================================\n");

  return res.status(out.status).json(out.body);
});

// ======================================
// ALERTS
// ======================================

app.get(
  "/api/alerts",
  authenticateToken,
  authorizeRoles("admin", "staff", "civilian"),
  async (req, res) => {
    try {
      const result = await pool.query(
        `SELECT alerts.*, bridges.name AS bridge_name,
                bridges.code AS bridge_code
         FROM alerts
         JOIN bridges ON alerts.bridge_id = bridges.id
         ORDER BY alerts.timestamp DESC
         LIMIT 50`
      );

      res.json(result.rows);
    } catch (err) {
      console.error(err);

      res.status(500).json({
        error: "Something went wrong fetching alerts",
      });
    }
  }
);

// ======================================
// USER REGISTRATION
// ======================================

app.post("/api/register", async (req, res) => {
  try {
    const body = req.body || {};

    const {
      name,
      surname,
      username,
      password,
      phone_number,
    } = body;

    if (
      typeof name !== "string" ||
      typeof surname !== "string" ||
      typeof username !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !surname.trim() ||
      !username.trim() ||
      !password
    ) {
      return res.status(400).json({
        error: "Name, surname, username and password are required.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        error: "Password must be at least 8 characters long.",
      });
    }

    const password_hash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users
        (name, surname, username, password_hash, phone_number, role)
       VALUES ($1, $2, $3, $4, $5, 'civilian')
       RETURNING id, name, surname, username, phone_number, role`,
      [
        name.trim(),
        surname.trim(),
        username.trim(),
        password_hash,
        typeof phone_number === "string" && phone_number.trim()
          ? phone_number.trim()
          : null,
      ]
    );

    res.status(201).json({
      message: "Account created successfully.",
      user: result.rows[0],
    });

  } catch (err) {
    console.error("Registration error:", err);

    if (err.code === "23505") {
      return res.status(409).json({
        error: "That username is already taken. Please choose another.",
      });
    }

    res.status(500).json({
      error: "Something went wrong while creating your account.",
    });
  }
});

// ======================================
// ADMIN USER MANAGEMENT
// ======================================

app.post(
  "/api/users",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const body = req.body || {};

      const {
        name,
        surname,
        username,
        password,
        phone_number,
        role,
      } = body;

      if (
        !name ||
        !surname ||
        !username ||
        !password ||
        !role
      ) {
        return res.status(400).json({
          error: "Name, surname, username, password and role are required.",
        });
      }

      if (password.length < 8) {
        return res.status(400).json({
          error: "Password must be at least 8 characters long.",
        });
      }

      if (!["admin", "staff", "civilian"].includes(role)) {
        return res.status(400).json({
          error: "Invalid user role.",
        });
      }

      const password_hash = await bcrypt.hash(password, 10);

      const result = await pool.query(
        `INSERT INTO users
          (name, surname, username, password_hash, phone_number, role)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, name, surname, username, phone_number, role`,
        [
          name,
          surname,
          username,
          password_hash,
          phone_number || null,
          role,
        ]
      );

      res.status(201).json(result.rows[0]);

    } catch (err) {
      console.error(err);

      if (err.code === "23505") {
        return res.status(409).json({
          error: "That username is already taken.",
        });
      }

      res.status(500).json({
        error: "Something went wrong creating the user",
      });
    }
  }
);

app.get(
  "/api/users",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const result = await pool.query(
        `SELECT id, name, surname, username, phone_number, role
         FROM users WHERE is_active = true`
      );

      res.json(result.rows);
    } catch (err) {
      console.error(err);

      res.status(500).json({
        error: "Something went wrong fetching users",
      });
    }
  }
);

app.delete(
  "/api/users/:id",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const userId = req.params.id;

      const result = await pool.query(
        `UPDATE users SET is_active = false
         WHERE id = $1 RETURNING id, name, surname, username, role`,
        [userId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          error: "User not found",
        });
      }

      res.json({
        message: "User marked inactive",
        user: result.rows[0],
      });
    } catch (err) {
      console.error(err);

      res.status(500).json({
        error: "Something went wrong deleting the user",
      });
    }
  }
);

// ======================================
// LOGIN
// ======================================

app.post("/api/login", async (req, res) => {
  try {
    const body = req.body || {};
    const { username, password } = body;

    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !username.trim() ||
      !password
    ) {
      return res.status(400).json({
        error: "Username and password are required",
      });
    }

    const result = await pool.query(
      "SELECT * FROM users WHERE username = $1",
      [username.trim()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        error: "Invalid username or password",
      });
    }

    const user = result.rows[0];

    if (!user.is_active) {
      return res.status(403).json({
        error: "This account is inactive",
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        error: "Invalid username or password",
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured.");
    }

    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        surname: user.surname,
        username: user.username,
        role: user.role,
      },
    });

  } catch (err) {
    console.error("Login error:", err);

    res.status(500).json({
      error: "Something went wrong logging in",
    });
  }
});

// ======================================
// MQTT SUBSCRIBER (ESP32 readings)
// ======================================

// Must match MQTT_TOPIC in the ESP32 sketch exactly.
const MQTT_TOPIC =
  process.env.MQTT_TOPIC || "safebridge-ashley-12/readings";

const mqttClient = mqtt.connect("mqtt://broker.hivemq.com:1883");

mqttClient.on("connect", () => {
  console.log("MQTT connected to broker");

  mqttClient.subscribe(MQTT_TOPIC, (err) => {
    if (err) {
      console.error("MQTT subscribe error:", err);
    } else {
      console.log("Subscribed to topic:", MQTT_TOPIC);
    }
  });
});

mqttClient.on("message", async (topic, message) => {
  console.log("\n========== MQTT MESSAGE RECEIVED ==========");
  console.log("Topic:", topic);

  try {
    const data = JSON.parse(message.toString());

    console.log("Payload:", data);

    const out = await processReading(data);

    console.log("MQTT reading processed. Status:", out.status);
  } catch (err) {
    console.error("MQTT message error:", err.message);
  }

  console.log("===========================================\n");
});

mqttClient.on("error", (err) => {
  console.error("MQTT error:", err.message);
});

// ======================================
// START SERVER
// ======================================

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});