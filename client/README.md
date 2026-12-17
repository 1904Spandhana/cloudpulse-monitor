# CloudPulse — Real-Time Uptime & Latency Monitor

**CloudPulse** is a full-stack MERN application that continuously monitors websites and REST APIs, tracks response times, diagnoses network bottlenecks, and automatically manages downtime incidents.

## Live Demo
* **Frontend (Vercel):** `<your-vercel-url>`
* **Backend API (Render):** `<your-render-url>/api/health`

## Key Features
* **Automated Ping Scheduler:** Uses `node-cron` to ping all monitored endpoints every minute and classify them as `UP`, `DEGRADED`, or `DOWN`.
* **5-Stage Latency Diagnosis:** Breaks down every request into **DNS Lookup**, **TCP Connect**, **SSL/TLS Handshake**, **Server Processing (TTFB)**, and **Download Time** with a plain-English bottleneck explanation.
* **Automatic Incident Management:** Opens an incident automatically when an endpoint goes `DOWN` and resolves it as soon as the endpoint recovers.
* **Interactive Dashboard:** Real-time KPI cards, manual instant-ping trigger, uptime percentage (last 50 checks), and live latency area charts built with Recharts.

## Tech Stack
* **Frontend:** React, Vite, Tailwind CSS, Recharts, Lucide React, Axios
* **Backend:** Node.js, Express.js, Mongoose, `node-cron`
* **Database:** MongoDB (MongoDB Atlas / Local)

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check for the CloudPulse API |
| `GET` | `/api/monitors` | Fetch all monitored endpoints |
| `POST` | `/api/monitors` | Create a new monitor and trigger an immediate ping |
| `GET` | `/api/monitors/:id` | Get monitor details, uptime %, recent logs, and incidents |
| `PUT` | `/api/monitors/:id` | Update a monitor's configuration |
| `DELETE` | `/api/monitors/:id` | Delete a monitor and its associated logs/incidents |
| `POST` | `/api/monitors/:id/ping` | Manually trigger an on-demand ping |
| `GET` | `/api/incidents` | Fetch recent global incidents |

## Local Setup

### 1. Clone the Repository
```bash
git clone https://github.com/1904Spandhana/cloudpulse.git
cd cloudpulse