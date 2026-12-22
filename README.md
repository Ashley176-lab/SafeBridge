# SafeBridge – IoT Bridge Monitoring and Early Warning System

## 1. Project Overview

SafeBridge is an IoT-based bridge monitoring and early warning system designed to monitor water levels around bridges and help provide early warnings when potentially dangerous conditions are detected.

The system uses an ESP32 to collect sensor readings. These readings are sent to the backend, processed and stored in a database. Users can access the website to view bridge monitoring information and receive SMS notifications when conditions change.

The project includes a web application, backend API, database and an ESP32 hardware simulation.

## 2. Main Features

- Real-time bridge monitoring.
- Monitoring of water levels using an ultrasonic sensor.
- Dashboard displaying bridge information and monitoring data.
- Graphs for viewing monitoring readings.
- SMS notifications when bridge conditions change.
- User registration and login.
- Different access levels for administrators, municipal employees and citizens.
- Weather information for registered bridge locations.
- ESP32 hardware simulation using Wokwi.

## 3. Technologies Used

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js, Express.js |
| Database | Neon PostgreSQL |
| Hardware simulation | ESP32, Wokwi |
| Sensor | Ultrasonic sensor |
| MQTT communication | HiveMQ |
| Authentication | JWT and bcrypt |
| SMS notifications | Africa's Talking Sandbox |
| Hosting | Render |
| API testing | Thunder Client |

## 4. System Architecture

The system consists of the ESP32 simulation, MQTT communication, backend API, PostgreSQL database and website.

```mermaid
flowchart TD
    A[ESP32 and Ultrasonic Sensor] --> B[HiveMQ MQTT Broker]
    B --> C[Node.js Backend API]
    C --> D[Neon PostgreSQL Database]
    C --> E[SMS Notifications]
    D --> F[SafeBridge Website]
    C --> F
    F --> G[Administrator]
    F --> H[Municipal Employee]
    F --> I[Citizen]
```

## 5. Live Website

The SafeBridge website is hosted on Render.

**Website:** https://safebridge-frontend.onrender.com/login.html

### Login Screen

Users can log in to access the system.

![SafeBridge Login Screen](images/login-screen.png)

### Dashboard

The dashboard displays bridge monitoring information and allows users to view the available system information.

![SafeBridge Dashboard](images/dashboard-screen.png)

### Monitoring Graph

The graph forms part of the dashboard and provides a visual representation of the monitoring readings.

![SafeBridge Monitoring Graph](images/graph-screen.png)

### SMS Notifications

The system sends SMS notifications when the bridge monitoring status changes.

![SafeBridge SMS Screen](images/sms-screen.png)

## 6. ESP32 Hardware Simulation

The hardware simulation was developed using Wokwi because the physical prototype was not available during the individual development of SafeBridge.

**Wokwi Simulation:** https://wokwi.com/projects/482813560654794753

The simulation uses an ESP32 and an ultrasonic sensor to measure the distance between the sensor and the water surface.

### Components Used

- ESP32
- Ultrasonic sensor
- Servo motor
- Buzzer
- OLED display
- Red LED
- Green LED

### Safe Condition

When the water level is within the safe range, the green LED indicates that conditions are safe.

![SafeBridge Safe Condition](images/safe_wokwi.png)

### Critical Condition

When the measured distance reaches the critical threshold, the red LED and buzzer are activated. A countdown begins before the servo motor closes the bridge barrier.

![SafeBridge Critical Condition](images/danger_wokwi.png)

### Monitoring Conditions

| Condition | Sensor Reading | System Response |
|---|---|---|
| Safe | Above 250 cm | Green LED indicates safe conditions. |
| Warning | Above 150 cm and up to 250 cm | Warning condition is displayed. |
| Critical | 150 cm or below | Red LED and buzzer activate, followed by a countdown and barrier closure. |

The barrier remains closed until the system detects that conditions have returned to the safe range.

## 7. User Roles

SafeBridge provides different access levels depending on the type of user.

| User Role | Functions |
|---|---|
| Administrator | View the dashboard, add and delete bridges, and manage municipal employee accounts. |
| Municipal Employee | Log in and view the monitoring dashboard. |
| Citizen | Register an account, log in, view the dashboard and receive SMS notifications. |

Citizens can create their own accounts, while municipal employee accounts are managed by the administrator.

## 8. Backend and Database

The backend was developed using Node.js and Express.js. It handles communication between the website, database and monitoring system.

Neon PostgreSQL is used to store system information, including:

- User accounts and login details.
- Registered bridges.
- Sensor readings.
- Monitoring alerts.
- Cached weather information.

Passwords are hashed using bcrypt before being stored in the database. JWT is used for authentication.

## 9. MQTT Communication

MQTT is used to send sensor readings from the ESP32 simulation to the backend through the HiveMQ broker.

The ESP32 publishes readings to the following MQTT topic:

`safebridge-ashley-12/readings`

The backend subscribes to the topic, receives the readings and processes them before updating the database.

## 10. SMS Notifications

Africa's Talking Sandbox was used to implement SMS notifications.

Notifications are sent when the monitoring status changes, rather than sending repeated messages for every sensor reading.

The sandbox was used for testing the notification functionality. Sending SMS messages to real phone numbers requires a live account with the necessary credits.

## 11. Testing

The system was tested to check that the different components work correctly.

| Component | Testing Method |
|---|---|
| Website | Tested login, registration and dashboard functionality. |
| Backend API | Tested endpoints using Thunder Client. |
| Database | Checked that user details, bridges, readings and alerts were stored correctly. |
| MQTT | Tested communication between the ESP32 simulation and backend. |
| SMS | Tested notification functionality using Africa's Talking Sandbox. |
| Hardware simulation | Tested safe, warning and critical conditions using Wokwi. |

## 12. Deployment

The project uses the following platforms:

| Component | Platform |
|---|---|
| Frontend | Render |
| Backend | Render |
| Database | Neon |
| MQTT Broker | HiveMQ |
| Hardware Simulation | Wokwi |

## 13. Future Improvements

- Improve the system's monitoring and reporting capabilities.
- Add more monitoring features.
- Improve the dashboard and data visualisation.
- Expand testing with physical hardware.
- Integrate live SMS notifications.

## 14. Author

**Ashley Van Der Merwe**

Individual SafeBridge Project

GitHub: https://github.com/Ashley176-lab
