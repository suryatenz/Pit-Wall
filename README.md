# Pit Wall — F1 Analytics Cockpit

> The pit wall is where strategy is born. Engineers sit race-side with live telemetry, historical data, and predictive models — making split-second decisions that win championships. This app brings that experience to your browser.

Pit Wall is a full-stack Formula 1 analytics platform built on 70+ years of historical race data (1950–2024). Explore driver careers, simulate alternate championship outcomes, compare legends across eras, and run AI-powered race predictions — all through a sleek, data-driven interface.

---

## Features

| Page | What it does |
|---|---|
| **Dashboard** | All-time stats — win leaders, constructor dominance, global overview |
| **Race Predictor** | Build a custom starting grid, pick a season + circuit, get AI-predicted finishing order with confidence scores |
| **Championship Simulator** | Adjust a driver's points (+/- 200) and see how the title fight would have changed |
| **Driver Profiles** | Career stats, radar charts, win maps, team history for every driver |
| **Season Review** | Race winners, standings progression, constructor battle per season |
| **Circuit Analytics** | Pole-to-win rates, all-time winners, yearly history per circuit |
| **Driver Comparison** | Head-to-head stats across shared seasons |

---

## Tech Stack

**Backend**
- Python 3.10+
- FastAPI — REST API
- scikit-learn — Random Forest ML model
- pandas — data processing
- joblib — model serialization
- uvicorn — ASGI server

**Frontend**
- React 18 + Vite
- Tailwind CSS v3
- Framer Motion — animations and drag-and-drop
- Recharts — data visualizations
- Lucide React — icons
- Axios — HTTP client

---

## Project Structure

```
Pit-Wall/
├── backend/
│   ├── app/
│   │   ├── main.py               # FastAPI entry point, CORS, router registration
│   │   ├── api/routes/
│   │   │   ├── drivers.py        # /api/drivers
│   │   │   ├── seasons.py        # /api/seasons
│   │   │   ├── circuits.py       # /api/circuits
│   │   │   ├── predict.py        # /api/predict/race
│   │   │   └── ml.py             # /api/ml/train, /api/ml/load, /api/ml/stats
│   │   ├── ml/
│   │   │   └── predictor.py      # Random Forest model — train, load, predict
│   │   └── services/
│   │       ├── data_loader.py    # ETL layer — reads all 14 CSVs with LRU cache
│   │       └── analytics.py      # Business logic — all analytics functions
│   ├── data/                     # Kaggle F1 dataset CSVs (14 files)
│   └── requirements.txt
│
└── frontend/
    ├── src/
    │   ├── api/f1api.js           # Centralized Axios API layer
    │   ├── components/
    │   │   ├── Navbar.jsx
    │   │   └── ui/               # GlassCard, Loader, SectionHeader, StatCard
    │   └── pages/
    │       ├── Dashboard.jsx
    │       ├── Predict.jsx
    │       ├── Simulator.jsx
    │       ├── Drivers.jsx
    │       ├── Seasons.jsx
    │       └── Circuits.jsx
    ├── tailwind.config.js
    └── package.json
```

---

## Setup & Installation

### Prerequisites

- Python 3.10 or higher
- Node.js 18 or higher
- pip

---

### 1. Clone the repository

```bash
git clone https://github.com/suryatenz/Pit-Wall.git
cd Pit-Wall
```

---

### 2. Backend Setup

```bash
cd backend
```

Create and activate a virtual environment:

```bash
# Windows
python -m venv .venv
.\.venv\Scripts\activate

# macOS / Linux
python -m venv .venv
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the backend server:

```bash
uvicorn app.main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`  
Interactive API docs at `http://localhost:8000/docs`

---

### 3. Frontend Setup

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

The app will be available at `http://localhost:5173`

---

### 4. Train the ML Model

Once both servers are running:

1. Open `http://localhost:5173`
2. Go to the **Dashboard** page
3. Click **Train Model** — this trains the Random Forest on all historical race data and saves it to `backend/data/f1_model.joblib`
4. Training takes about 30–60 seconds
5. The model auto-loads on every subsequent backend restart

> The `.joblib` model file is excluded from git. You must train it once after cloning.

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/drivers` | All drivers list |
| GET | `/api/drivers/{id}/profile` | Full driver career profile |
| GET | `/api/drivers/compare/{id1}/{id2}` | Head-to-head comparison |
| GET | `/api/seasons` | Available seasons |
| GET | `/api/seasons/{year}` | Full season summary |
| GET | `/api/seasons/{year}/grid-data` | Drivers + circuits + teams for a season |
| POST | `/api/seasons/{year}/simulate` | Championship simulation scenario |
| GET | `/api/circuits` | All circuits |
| GET | `/api/circuits/{id}` | Circuit historical stats |
| POST | `/api/predict/race` | AI race prediction |
| POST | `/api/ml/train` | Train the ML model |
| POST | `/api/ml/load` | Load saved model from disk |
| GET | `/api/ml/stats` | Model performance stats |

---

## Stopping the Servers

```bash
# Windows PowerShell — stop both
Stop-Process -Name python, node -Force

# Stop backend only
Stop-Process -Name python -Force

# Stop frontend only
Stop-Process -Name node -Force
```

---

## Dataset

This project uses the **Formula 1 World Championship (1950–2024)** dataset from Kaggle.

**Download:** [kaggle.com/datasets/rohanrao/formula-1-world-championship-1950-2020](https://www.kaggle.com/datasets/rohanrao/formula-1-world-championship-1950-2020)

After downloading, place all 14 CSV files inside `backend/data/`:

```
backend/data/
├── circuits.csv
├── constructor_results.csv
├── constructor_standings.csv
├── constructors.csv
├── driver_standings.csv
├── drivers.csv
├── lap_times.csv
├── pit_stops.csv
├── qualifying.csv
├── races.csv
├── results.csv
├── seasons.csv
├── sprint_results.csv
└── status.csv
```

> **Note:** The CSV files are included in this repository for convenience. They are sourced from the Kaggle dataset above, originally compiled from the [Ergast Motor Racing Developer API](http://ergast.com/mrd/). All data credits go to the original authors. If you encounter any data-related issues or the CSVs are missing, download them directly from the Kaggle link above and place them in `backend/data/`.
