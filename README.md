# SafeBridge – IoT Bridge Monitoring and Early Warning System

## 1. Project Overview
This project originally started as a group project developed as part of my Internet of Things qualification at Durban University of Technology. The original project focused on developing an IoT-enabled bridge monitoring system for real-time flood detection and early warning designed to monitor water levels around bridges and provide early warnings when potentially dangerous conditions are detected.

After the group project, I continued working on my own version of the system independently. I developed and improved the website, expanded its functionality to include public access, connected the frontend to the backend and database, implemented MQTT communication and developed an ESP32 simulation using Wokwi.

This individual development allowed me to further explore and apply my knowledge of web development, backend development, database management and IoT.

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
| Hardware Simulation | ESP32, Wokwi |
| Sensor | Ultrasonic Sensor |
| MQTT Communication | HiveMQ |
| Authentication | JWT and bcrypt |
| SMS Notifications | Africa's Talking Sandbox |
| Hosting | Render |
| API Testing | Thunder Client |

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

![Login Screen](images/Login%20screen.jpeg)

### Dashboard

The dashboard displays bridge monitoring information and allows users to view the available system information.

![Dashboard Screen](images/dashboard%20screen.jpeg)

### Monitoring Graph

The graph forms part of the dashboard and provides a visual representation of the monitoring readings.

![Graph Screen](images/graph%20screen.jpeg)

### SMS Notifications

The system sends SMS notifications when the bridge monitoring status changes.

![SMS Screen](images/sms%20screen.jpeg)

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

When the measured distance is within the safe range, the green LED indicates that conditions are safe.

![Safe Wokwi Condition](images/safe_wokwi.jpeg)

### Critical Condition

When the measured distance reaches the critical threshold, the red LED and buzzer are activated. A countdown begins before the servo motor closes the bridge barrier.

![Danger Wokwi Condition](images/danger_wokwi.jpeg)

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
| Hardware Simulation | Tested safe, warning and critical conditions using Wokwi. |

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
