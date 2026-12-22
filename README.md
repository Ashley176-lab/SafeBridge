# SafeBridge – IoT Bridge Monitoring and Early Warning System

## 1. Project Overview

**SafeBridge** is an IoT-based bridge monitoring and early warning system designed to monitor bridge conditions and provide alerts when potentially dangerous conditions are detected.

The system uses an ESP32 simulation to monitor the distance between a sensor and the water surface. It communicates with a cloud-based backend, which processes sensor readings, stores information and supports the website's monitoring features.

This repository contains the individual development of the SafeBridge website and its integration with the Wokwi hardware simulation.

## 2. Main Features

- **Real-time bridge monitoring** using sensor readings.
- **Condition detection** to identify safe, warning and critical conditions.
- **Automatic barrier control** through the hardware simulation.
- **Monitoring dashboard** for viewing bridge information and sensor data.
- **User registration and login** for citizens.
- **Role-based access** for administrators, municipal employees and citizens.
- **Bridge management** by administrators.
- **Employee account management** by administrators.
- **SMS notifications** when monitoring conditions change.
- **Weather information** for registered bridge locations.

## 3. Technologies Used

| Component | Technology |
|:---|:---|
| Hardware simulation | Wokwi, ESP32 |
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js, Express.js |
| Database | Neon PostgreSQL |
| Communication | MQTT, HiveMQ |
| Hosting | Render |
| SMS notifications | Africa's Talking Sandbox |
| Authentication | JWT, bcrypt |
| API testing | Thunder Client |

## 4. System Architecture

The SafeBridge system consists of an ESP32 hardware simulation, an MQTT broker, a backend server, a database and a website.

The ESP32 publishes sensor readings to the HiveMQ MQTT broker. The backend subscribes to the MQTT topic, receives and processes the readings, and stores the relevant information in the Neon PostgreSQL database.

The website communicates with the backend through HTTP API requests. The backend also handles SMS notifications when bridge conditions change.

```mermaid
flowchart TD
    A[ESP32 - Wokwi Simulation] -->|Sensor readings| B[HiveMQ MQTT Broker]
    B -->|MQTT subscription| C[Node.js Backend - Render]
    D[SafeBridge Website - Render] <-->|HTTP API requests| C
    C <-->|Store and retrieve data| E[Neon PostgreSQL Database]
    C -->|SMS notifications| F[Africa's Talking Sandbox]
```

## 5. User Roles

SafeBridge supports three types of users:

| User Role | Description |
|:---|:---|
| **Administrator** | Can view the dashboard, add and delete bridges, and manage municipal employee accounts. |
| **Municipal Employee** | Can log in and view the monitoring dashboard. |
| **Citizen** | Can register an account, log in, view the dashboard and receive SMS notifications. |

**Account management:**

- Citizens can register their own accounts.
- Municipal employee accounts are created by the administrator.
- Administrators can manage bridge information and municipal employee accounts.

## 6. Hardware Simulation

The ESP32 hardware was simulated using **Wokwi**.

The simulation uses the following components:

- ESP32 microcontroller.
- Ultrasonic sensor to measure the distance between the sensor and the water surface.
- Servo motor to simulate a bridge barrier.
- Buzzer for audio alerts.
- Red LED to indicate critical conditions.
- Green LED to indicate safe conditions.
- OLED display to show system messages.

### Monitoring Conditions

The system uses sensor readings to identify different bridge conditions.

| Condition | Sensor Reading | System Response |
|:---|:---|:---|
| **Safe** | Above 250 cm | Green LED indicates safe conditions. |
| **Warning** | Above 150 cm and up to 250 cm | Warning status is displayed. |
| **Critical** | 150 cm or below | Red LED and buzzer activate, followed by a countdown before the barrier closes. |

The barrier remains closed until the sensor readings return to safe conditions.

## 7. MQTT Communication

**MQTT (Message Queuing Telemetry Transport)** is used to transmit sensor readings from the ESP32 simulation to the backend.

The system uses the **HiveMQ public MQTT broker**.

The ESP32 publishes readings to the following MQTT topic:

` safebridge-ashley-12/readings `

The backend subscribes to this topic and receives the sensor data for processing.

MQTT was used to support communication between the Wokwi simulation and the cloud-based backend.

## 8. Backend and Database

The backend was developed using **Node.js and Express.js**.

It is responsible for:

- Receiving and processing sensor readings.
- Handling communication between the website and database.
- Managing user registration and authentication.
- Managing user roles.
- Handling bridge management.
- Generating and storing alerts.
- Handling SMS notifications.
- Retrieving monitoring and weather information.

The system uses **Neon PostgreSQL** as its database.

### Database Tables

The main database tables include:

| Table | Purpose |
|:---|:---|
| **users** | Stores user account information and roles. |
| **bridges** | Stores bridge details and monitoring thresholds. |
| **readings** | Stores sensor readings and hardware status information. |
| **alerts** | Stores alerts generated when monitoring conditions require attention. |
| **weather_cache** | Stores cached weather information retrieved from the external weather service. |

**Security:** Passwords are hashed before being stored in the database.

## 9. SMS Notifications

SMS notifications are integrated using the **Africa's Talking Sandbox**.

The backend checks whether the bridge condition has changed from its previous status. When a change occurs, the system sends an appropriate SMS notification.

Notifications are sent when the monitoring condition changes between **safe, warning and critical**.

The Africa's Talking Sandbox was used to test SMS functionality. A live account would be required to send SMS messages to real mobile numbers.

## 10. Testing

Different testing methods were used to check the functionality and communication of the SafeBridge system.

| Testing Method | Purpose |
|:---|:---|
| **Wokwi** | Simulated the ESP32 and tested sensor readings, warning conditions and hardware responses. |
| **Thunder Client** | Sent HTTP requests to backend API endpoints to test their functionality and responses. |
| **Database testing** | Checked that sensor readings, alerts and user information were stored and retrieved correctly from Neon PostgreSQL. |
| **Africa's Talking Sandbox** | Tested the sending of SMS notifications. |
| **Website testing** | Checked user registration, login, dashboard access and different user roles. |

## 11. Deployment

The project uses the following online services:

| Service | Purpose |
|:---|:---|
| **Render** | Hosts the frontend and backend. |
| **Neon** | Provides the PostgreSQL database. |
| **HiveMQ** | Provides the MQTT message broker. |
| **Africa's Talking** | Provides the SMS sandbox for notification testing. |
| **Wokwi** | Provides the ESP32 hardware simulation environment. |

## 12. Future Improvements

Possible future improvements include:

- Extending the functionality available to municipal employees.
- Improving the system's monitoring and notification capabilities.
- Testing SMS notifications using a live SMS service account.
- Testing the system with physical hardware.
- Further improving the website's functionality and user experience.

## 13. Author

**Developed by:** Ashley Van Der Merwe

**Project:** SafeBridge – IoT Bridge Monitoring and Early Warning System
