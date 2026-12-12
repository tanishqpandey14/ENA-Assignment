# Spotter AI - Weather-Aware Truck Routing

Full-stack web application built with **React + Vite + Tailwind CSS + MapLibre GL JS** and **Django + Django REST Framework** that evaluates commercial trucking corridors against real-time hourly weather forecasts and cargo load weight rules.

## Key Features
- **Multi-Route Corridor Generation:** Generates 3 alternative driving routes between any origin and destination with polyline distance interpolation and waypoint detour fallback.
- **ETA-Synchronized Weather Sampling:** Samples checkpoints every **10, 25, or 50 miles** and queries Open-Meteo's hourly forecast aligned to the truck's estimated arrival time at each mile marker.
- **Load-Aware Risk Engine:** Classifies Wind, Rain, and Snow into `Low`, `Moderate`, `High`, `Severe`, and `No Travel`, dynamically upgrading risk when cargo weight exceeds `30,000 lb` (at 45–54 mph winds) or `40,000 lb` (at 35–44 mph winds).
- **Deterministic Route Ranking:** Ranks candidate routes by avoiding `No Travel` segments, minimizing `Severe` miles, minimizing `High` miles, minimizing segment-weighted average risk, and minimizing total travel duration.
- **Interactive WebGL Map & 0–48h Heatmap:** Renders all 3 routes, interactive risk checkpoints with ETA/weather popups, and a 48-hour corridor heatmap slider with pre-fetched hourly GeoJSON frames for zero-latency scrubbing.

## Local Setup

### 1. Backend (Django)
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: .\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py test
python manage.py runserver
```

### 2. Frontend (React)
```bash
cd frontend
npm install
npm run dev
```

## Deployment
- **Backend (Render):** Build Command: `pip install -r requirements.txt` | Start Command: `gunicorn config.wsgi:application`
- **Frontend (Vercel):** Root Directory: `frontend` | Env Var: `VITE_API_URL` set to your deployed backend URL.
