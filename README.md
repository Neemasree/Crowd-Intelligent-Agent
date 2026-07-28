# Crowd Intelligence Agent

A real-time entrance-congestion dashboard for event teams. It combines a React visualisation with a Flask API that calculates projected queue occupancy, assigns a risk level, recommends actions, and stores alert history in MongoDB.

## Features

- Projects queue size after an incoming group enters.
- Classifies occupancy as **LOW**, **MEDIUM**, **HIGH**, or **CRITICAL**.
- Shows a live venue/gate visualisation and capacity bar.
- Provides escalation recommendations for elevated crowd risk.
- Supports optional five-second auto-monitoring and browser voice alerts.
- Persists current queue state and analysis history in MongoDB.
- Exposes an orchestration-friendly alert endpoint.

## Stack

- Frontend: React 18, Vite
- Backend: Flask, Flask-CORS
- Persistence: MongoDB via PyMongo

## Quick start

### 1. Configure the backend

Create a `.env` file in the project root:

```env
MONGO_URI=mongodb://localhost:27017
MONGO_DB=crowd_agent
CROWD_PORT=5000
```

Install Python dependencies and start the API:

```bash
pip install -r requirements.txt
python app.py
```

The API starts at `http://localhost:5000` by default.

### 2. Start the dashboard

In a second terminal:

```bash
npm install
npm run dev
```

Open the Vite URL displayed in the terminal (normally `http://localhost:5173`). The development server proxies `/api` calls to Flask.

## Risk levels

| Projected occupancy | Severity | Meaning |
| --- | --- | --- |
| Below 85% | LOW | Queue is within safe limits. |
| 85%–94.9% | MEDIUM | Queue is approaching capacity. |
| 95%–99.9% | HIGH | Queue is about to exceed capacity. |
| 100% or more | CRITICAL | Gate capacity has been reached or exceeded. |

Projected occupancy is calculated as:

```text
(current queue + incoming group) / gate capacity × 100
```

## API

### Analyse a queue

`POST /api/crowd`

```json
{
  "queue": 185,
  "capacity": 200,
  "incoming_group": 20
}
```

The response includes the severity, recommended actions, projected queue, occupancy percentage, timestamp, and saved queue state.

### Other endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/crowd/state` | Get the saved current queue. |
| `GET` | `/api/crowd/history?limit=20` | Retrieve recent analyses. |
| `DELETE` | `/api/crowd/history` | Clear saved history and queue state. |
| `POST` | `/api/crowd/orchestrator` | Analyse an event and return a `should_alert` flag. |

## Tests and build

```bash
python -m unittest test_agent.py
npm run build
```

## Notes

- MongoDB must be reachable for API requests and history persistence.
- Keep `.env` local; it is intentionally excluded from version control.
- This tool supports operational decision-making and should be used alongside trained event and safety personnel.
