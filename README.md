# CloudPulse – Real-Time Uptime & Latency Monitor

**CloudPulse** is a full-stack MERN application built to monitor website and API endpoints in real time, track uptime and latency metrics, diagnose slow response phases (such as TTFB), and log incidents.

- **Live Demo:** https://cloudpulse-monitor.vercel.app
- **Backend API:** https://cloudpulse-monitor.onrender.com/api
- **GitHub Repository:** https://github.com/1904Spandhana/cloudpulse-monitor

---

## Features and Functionality

- **Endpoint Monitoring:** Add, view, ping, and delete monitored URLs with live `UP` / `DOWN` operational status.
- **Dashboard Summary:** Real-time cards displaying Total Monitors, Operational count, Down count, and Open Incidents.
- **Latency Visualization:** Interactive latency chart tracking response times over the latest checks alongside configured thresholds.
- **Check Diagnostics:** Breakdown of the latest ping result, highlighting the slowest response phase (e.g., Server TTFB).
- **Persistent Storage:** All monitor configurations and check history persist in MongoDB Atlas.
- **Validation & Error Handling:** Server-side input validation with clean `400` error responses and graceful handling of network and database errors.

---

## Technologies Used

- **Frontend:** React.js (Vite), JavaScript, CSS
- **Backend:** Node.js, Express.js
- **Database:** MongoDB Atlas (Mongoose)
- **Deployment:** Vercel (Frontend), Render (Backend)
- **AI Development Tool:** Code0 VS Code Extension (`frigga.code0`)

---

## Application Architecture

```text
React (Vite) Frontend (Vercel)
        │
        │  REST API requests (VITE_API_URL)
        ▼
Node.js + Express.js Backend (Render)
        │
        │  Mongoose ODM
        ▼
MongoDB Atlas Database
client/ — React + Vite frontend containing the monitoring dashboard, charts, and modular components (including DiagnosisCard).

server/ — Express REST API handling monitor CRUD operations, live ping checks, input validation, and MongoDB Atlas integration.

.code0/tasks/ — Task logs documenting development steps assisted by Code0.

Setup and Installation Instructions
Prerequisites
Node.js (v18+ recommended)

npm

A MongoDB Atlas connection string

1. Clone the repository
Bash
git clone [https://github.com/1904Spandhana/cloudpulse-monitor.git](https://github.com/1904Spandhana/cloudpulse-monitor.git)
cd cloudpulse-monitor
2. Configure the Backend (server)
Bash
cd server
npm install
Create a .env file inside server/:

Code snippet
MONGO_URI=your_mongodb_atlas_connection_string
PORT=5000
3. Configure the Frontend (client)
Bash
cd ../client
npm install
Create a .env file inside client/:

Code snippet
VITE_API_URL=http://localhost:5000/api
(For production on Vercel, VITE_API_URL is configured as a Config environment variable pointing to https://cloudpulse-monitor.onrender.com/api.)

Instructions to Run the Application
Open two terminal windows:

Terminal 1 – Backend:

Bash
cd server
npm start
Terminal 2 – Frontend:

Bash
cd client
npm run dev
Open the local Vite URL (typically http://localhost:5173) in your browser to use CloudPulse locally.

Screenshots
![CloudPulse Dashboard](./Dashboard.png)

AI Development Experience (Code0 VS Code Extension)
During development, I used the Code0 VS Code Extension (frigga.code0) as a pair-programming assistant to accelerate component refactoring, improve API validation, and streamline debugging. Rather than accepting generated code blindly, I reviewed each suggestion, ran local and live tests, and verified API responses and database operations independently.

Specific Tasks Where Code0 Was Used
Extracting the DiagnosisCard Component (client/)

How Code0 helped: Assisted in refactoring the check diagnosis UI out of the main dashboard view into a reusable DiagnosisCard component.

What I independently verified: Checked that props (last check diagnosis, total latency, TTFB phase) rendered identically on both local and production builds with no console errors.

Final outcome: Cleaner, more maintainable frontend component structure.

Adding Input Validation & Clean 400 Error Responses (server/)

How Code0 helped: Suggested validation checks for monitor creation endpoints and structured 400 Bad Request error responses.

What I independently verified: Tested missing/invalid URL payloads against the Express API to confirm proper 400 status codes and clear error messages instead of unhandled crashes.

Final outcome: More reliable API error handling and safer database writes.

MongoDB DNS / Connection Troubleshooting (server/)

How Code0 helped: Assisted in diagnosing and configuring Google DNS resolution for MongoDB Atlas connectivity.

What I independently verified: Confirmed the Render backend connected cleanly to MongoDB Atlas and persisted newly created monitors across page refreshes.

Final outcome: Stable database connectivity in both local and deployed environments.

Deployment & Environment Variable Debugging (Vercel + Render)

How Code0 helped: Helped trace frontend-to-backend connectivity issues related to API base URL routing and environment variable configuration.

What I independently verified: Verified VITE_API_URL was set as a Config variable in Vercel pointing to https://cloudpulse-monitor.onrender.com/api, performed a clean redeploy, and tested adding and pinging a live monitor (https://www.google.com).

Final outcome: End-to-end communication works smoothly across Vercel, Render, and MongoDB Atlas.

Known Limitations
Render Free-Tier Cold Start: The backend service may take a few seconds to wake up after a period of inactivity, which can delay the initial dashboard load.

Polling Scope: Monitor checks are triggered manually or during active dashboard sessions rather than via a dedicated background cron worker.

No Authentication Layer: Designed as a single-workspace monitoring dashboard without user accounts or role-based access control.
